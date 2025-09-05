from flask import Blueprint, request, jsonify, send_file, make_response
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from datetime import datetime, timedelta
import io
import csv
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
from src.models.user import db
from src.models.employee import Employee
from src.models.attendance import Attendance
from src.models.leave_request import LeaveRequest
from src.utils.timezone_utils import format_vietnam_time, vietnam_now_naive

reports_enhanced_bp = Blueprint('reports_enhanced', __name__)

@reports_enhanced_bp.route('/reports/dashboard/stats', methods=['GET'])
@jwt_required()
def get_dashboard_stats():
    """Lấy thống kê cho dashboard HR"""
    try:
        current_user_id = int(get_jwt_identity())
        claims = get_jwt()
        user_type = claims.get('type')
        
        # Chỉ HR mới có thể xem thống kê
        if user_type != 'hr':
            return jsonify({'error': 'Chỉ HR mới có thể xem thống kê'}), 403
        
        today = datetime.now().date()
        
        # Thống kê cơ bản
        total_employees = Employee.query.count()
        
        # Chấm công hôm nay
        today_attendance = Attendance.query.filter(
            db.func.date(Attendance.timestamp) == today
        ).count()
        
        # Yêu cầu xin nghỉ chờ duyệt
        pending_leaves = LeaveRequest.query.filter(LeaveRequest.status == 'pending').count()
        
        # Thống kê theo phòng ban
        department_stats = db.session.query(
            Employee.department,
            db.func.count(Employee.id).label('total')
        ).group_by(Employee.department).all()
        
        # Lấy chấm công hôm nay theo phòng ban
        today_attendance_by_dept = db.session.query(
            Employee.department,
            db.func.count(Attendance.id).label('present_today')
        ).join(Employee).filter(
            db.func.date(Attendance.timestamp) == today
        ).group_by(Employee.department).all()
        
        # Tạo dict để lookup
        today_dict = {item.department: item.present_today for item in today_attendance_by_dept}
        
        departments = []
        for dept_stat in department_stats:
            present_today = today_dict.get(dept_stat.department, 0)
            departments.append({
                'department': dept_stat.department,
                'total_employees': dept_stat.total,
                'present_today': present_today,
                'absent_today': dept_stat.total - present_today
            })
        
        # Thống kê 7 ngày gần đây
        week_stats = []
        for i in range(7):
            date = today - timedelta(days=i)
            attendance_count = Attendance.query.filter(
                db.func.date(Attendance.timestamp) == date
            ).count()
            week_stats.append({
                'date': date.strftime('%Y-%m-%d'),
                'attendance_count': attendance_count
            })
        
        week_stats.reverse()  # Sắp xếp từ cũ đến mới
        
        return jsonify({
            'total_employees': total_employees,
            'today_attendance': today_attendance,
            'pending_leaves': pending_leaves,
            'departments': departments,
            'week_stats': week_stats,
            'attendance_rate': round((today_attendance / total_employees * 100), 2) if total_employees > 0 else 0
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@reports_enhanced_bp.route('/reports/attendance/enhanced', methods=['GET'])
@jwt_required()
def get_enhanced_attendance_report():
    """Lấy báo cáo chấm công nâng cao với xuất Excel"""
    try:
        current_user_id = int(get_jwt_identity())
        claims = get_jwt()
        user_type = claims.get('type')
        
        # Chỉ HR mới có thể xem báo cáo
        if user_type != 'hr':
            return jsonify({'error': 'Chỉ HR mới có thể xem báo cáo'}), 403
        
        # Lấy parameters
        start_date = request.args.get('start_date')
        end_date = request.args.get('end_date')
        department = request.args.get('department')
        employee_id = request.args.get('employee_id')
        export_format = request.args.get('export')  # 'excel' hoặc 'csv'
        
        # Tạo query
        query = db.session.query(Attendance, Employee).join(Employee)
        
        # Áp dụng filters
        if start_date:
            query = query.filter(Attendance.date >= start_date)
        if end_date:
            query = query.filter(Attendance.date <= end_date)
        if department:
            query = query.filter(Employee.department.ilike(f'%{department}%'))
        if employee_id:
            query = query.filter(Employee.id == employee_id)
        
        # Sắp xếp theo ngày mới nhất
        query = query.order_by(Attendance.date.desc(), Attendance.check_in_time.desc())
        
        results = query.all()
        
        # Nếu yêu cầu xuất file
        if export_format in ['excel', 'csv']:
            return export_attendance_to_file(results, export_format)
        
        # Format dữ liệu cho JSON response
        attendance_data = []
        for attendance, employee in results:
            attendance_data.append({
                'id': attendance.id,
                'employee_id': employee.id,
                'employee_code': employee.employee_code,
                'full_name': employee.full_name,
                'department': employee.department,
                'date': attendance.date.strftime('%Y-%m-%d'),
                'check_in_time': attendance.check_in_time.strftime('%H:%M:%S') if attendance.check_in_time else None,
                'check_out_time': attendance.check_out_time.strftime('%H:%M:%S') if attendance.check_out_time else None,
                'check_in_location': attendance.check_in_location,
                'check_out_location': attendance.check_out_location,
                'total_hours': attendance.total_hours,
                'status': attendance.status
            })
        
        # Thống kê
        total_records = len(attendance_data)
        departments = list(set([item['department'] for item in attendance_data]))
        
        return jsonify({
            'attendance_data': attendance_data,
            'total_records': total_records,
            'departments': departments,
            'filters': {
                'start_date': start_date,
                'end_date': end_date,
                'department': department,
                'employee_id': employee_id
            }
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

def export_attendance_to_file(results, format_type):
    """Xuất dữ liệu chấm công ra file Excel hoặc CSV"""
    
    if format_type == 'csv':
        # Xuất CSV
        output = io.StringIO()
        writer = csv.writer(output)
        
        # Header
        writer.writerow([
            'Mã NV', 'Họ tên', 'Phòng ban', 'Ngày', 
            'Giờ vào', 'Giờ ra', 'Tổng giờ', 'Trạng thái',
            'Vị trí vào', 'Vị trí ra'
        ])
        
        # Data
        for attendance, employee in results:
            writer.writerow([
                employee.employee_code,
                employee.full_name,
                employee.department,
                attendance.date.strftime('%Y-%m-%d'),
                attendance.check_in_time.strftime('%H:%M:%S') if attendance.check_in_time else '',
                attendance.check_out_time.strftime('%H:%M:%S') if attendance.check_out_time else '',
                attendance.total_hours or '',
                attendance.status,
                attendance.check_in_location or '',
                attendance.check_out_location or ''
            ])
        
        output.seek(0)
        
        # Tạo response
        filename = f"bao_cao_cham_cong_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"
        return send_file(
            io.BytesIO(output.getvalue().encode('utf-8-sig')),
            mimetype='text/csv',
            as_attachment=True,
            download_name=filename
        )
    
    else:  # Excel
        # Xuất Excel
        wb = Workbook()
        ws = wb.active
        ws.title = "Báo cáo chấm công"
        
        # Styling
        header_font = Font(bold=True, color="FFFFFF")
        header_fill = PatternFill(start_color="366092", end_color="366092", fill_type="solid")
        center_alignment = Alignment(horizontal="center", vertical="center")
        
        # Header
        headers = [
            'Mã NV', 'Họ tên', 'Phòng ban', 'Ngày', 
            'Giờ vào', 'Giờ ra', 'Tổng giờ', 'Trạng thái',
            'Vị trí vào', 'Vị trí ra'
        ]
        
        for col, header in enumerate(headers, 1):
            cell = ws.cell(row=1, column=col, value=header)
            cell.font = header_font
            cell.fill = header_fill
            cell.alignment = center_alignment
        
        # Data
        for row, (attendance, employee) in enumerate(results, 2):
            ws.cell(row=row, column=1, value=employee.employee_code)
            ws.cell(row=row, column=2, value=employee.full_name)
            ws.cell(row=row, column=3, value=employee.department)
            ws.cell(row=row, column=4, value=attendance.date.strftime('%Y-%m-%d'))
            ws.cell(row=row, column=5, value=attendance.check_in_time.strftime('%H:%M:%S') if attendance.check_in_time else '')
            ws.cell(row=row, column=6, value=attendance.check_out_time.strftime('%H:%M:%S') if attendance.check_out_time else '')
            ws.cell(row=row, column=7, value=attendance.total_hours or '')
            ws.cell(row=row, column=8, value=attendance.status)
            ws.cell(row=row, column=9, value=attendance.check_in_location or '')
            ws.cell(row=row, column=10, value=attendance.check_out_location or '')
        
        # Auto-adjust column widths
        for column in ws.columns:
            max_length = 0
            column_letter = column[0].column_letter
            for cell in column:
                try:
                    if len(str(cell.value)) > max_length:
                        max_length = len(str(cell.value))
                except:
                    pass
            adjusted_width = min(max_length + 2, 50)
            ws.column_dimensions[column_letter].width = adjusted_width
        
        # Save to BytesIO
        output = io.BytesIO()
        wb.save(output)
        output.seek(0)
        
        filename = f"bao_cao_cham_cong_{datetime.now().strftime('%Y%m%d_%H%M%S')}.xlsx"
        return send_file(
            output,
            mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            as_attachment=True,
            download_name=filename
        )

@reports_enhanced_bp.route('/reports/monthly/summary', methods=['GET'])
@jwt_required()
def get_monthly_summary():
    """Báo cáo tổng hợp cuối tháng"""
    try:
        current_user_id = int(get_jwt_identity())
        claims = get_jwt()
        user_type = claims.get('type')
        
        # Chỉ HR mới có thể xem báo cáo
        if user_type != 'hr':
            return jsonify({'error': 'Chỉ HR mới có thể xem báo cáo'}), 403
        
        # Lấy tháng/năm từ parameters hoặc dùng tháng hiện tại
        month = request.args.get('month', datetime.now().month)
        year = request.args.get('year', datetime.now().year)
        
        # Tính ngày đầu và cuối tháng
        start_date = datetime(int(year), int(month), 1).date()
        if int(month) == 12:
            end_date = datetime(int(year) + 1, 1, 1).date() - timedelta(days=1)
        else:
            end_date = datetime(int(year), int(month) + 1, 1).date() - timedelta(days=1)
        
        # Thống kê tổng quan
        total_employees = Employee.query.count()
        
        # Thống kê chấm công trong tháng
        monthly_attendance = db.session.query(
            Employee.id,
            Employee.employee_code,
            Employee.full_name,
            Employee.department,
            db.func.count(Attendance.id).label('days_present'),
            db.func.sum(Attendance.total_hours).label('total_hours')
        ).outerjoin(
            Attendance,
            db.and_(
                Employee.id == Attendance.employee_id,
                Attendance.date >= start_date,
                Attendance.date <= end_date
            )
        ).group_by(Employee.id).all()
        
        # Thống kê xin nghỉ trong tháng
        monthly_leaves = db.session.query(
            Employee.id,
            db.func.count(LeaveRequest.id).label('leave_requests'),
            db.func.sum(
                db.case(
                    [(LeaveRequest.status == 'approved', 1)],
                    else_=0
                )
            ).label('approved_leaves')
        ).outerjoin(
            LeaveRequest,
            db.and__(
                Employee.id == LeaveRequest.employee_id,
                LeaveRequest.start_date >= start_date,
                LeaveRequest.end_date <= end_date
            )
        ).group_by(Employee.id).all()
        
        # Kết hợp dữ liệu
        employee_summary = []
        for emp_att in monthly_attendance:
            # Tìm thông tin xin nghỉ tương ứng
            emp_leave = next((l for l in monthly_leaves if l.id == emp_att.id), None)
            
            working_days = (end_date - start_date).days + 1  # Tổng số ngày trong tháng
            days_present = emp_att.days_present or 0
            total_hours = float(emp_att.total_hours or 0)
            leave_requests = emp_leave.leave_requests if emp_leave else 0
            approved_leaves = emp_leave.approved_leaves if emp_leave else 0
            
            employee_summary.append({
                'employee_id': emp_att.id,
                'employee_code': emp_att.employee_code,
                'full_name': emp_att.full_name,
                'department': emp_att.department,
                'working_days': working_days,
                'days_present': days_present,
                'days_absent': working_days - days_present - approved_leaves,
                'total_hours': total_hours,
                'average_hours_per_day': round(total_hours / days_present, 2) if days_present > 0 else 0,
                'leave_requests': leave_requests,
                'approved_leaves': approved_leaves,
                'attendance_rate': round((days_present / working_days * 100), 2) if working_days > 0 else 0
            })
        
        # Thống kê tổng hợp
        summary_stats = {
            'total_employees': total_employees,
            'month': int(month),
            'year': int(year),
            'working_days': working_days,
            'total_attendance_records': sum([emp['days_present'] for emp in employee_summary]),
            'total_hours_worked': sum([emp['total_hours'] for emp in employee_summary]),
            'total_leave_requests': sum([emp['leave_requests'] for emp in employee_summary]),
            'total_approved_leaves': sum([emp['approved_leaves'] for emp in employee_summary]),
            'average_attendance_rate': round(sum([emp['attendance_rate'] for emp in employee_summary]) / len(employee_summary), 2) if employee_summary else 0
        }
        
        return jsonify({
            'summary_stats': summary_stats,
            'employee_summary': employee_summary,
            'period': {
                'start_date': start_date.strftime('%Y-%m-%d'),
                'end_date': end_date.strftime('%Y-%m-%d'),
                'month': int(month),
                'year': int(year)
            }
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@reports_enhanced_bp.route('/reports/attendance/export-excel', methods=['GET'])
@jwt_required()
def export_attendance_excel():
    """Xuất báo cáo chấm công ra Excel với group theo người và phòng ban"""
    try:
        current_user_id = int(get_jwt_identity())
        claims = get_jwt()
        user_type = claims.get('type')
        
        # Chỉ HR mới có thể xuất báo cáo
        if user_type != 'hr':
            return jsonify({'error': 'Chỉ HR mới có thể xuất báo cáo'}), 403
        
        # Lấy tham số query
        start_date_str = request.args.get('start_date')
        end_date_str = request.args.get('end_date')
        department = request.args.get('department')
        employee_id = request.args.get('employee_id')
        export_type = request.args.get('type', 'daily')  # daily hoặc monthly
        page = int(request.args.get('page', 1))
        per_page = int(request.args.get('per_page', 500))  # Giới hạn cho Excel
        
        # Set default dates if not provided
        if not start_date_str or not end_date_str:
            today = datetime.now().date()
            if export_type == 'monthly':
                start_date = today.replace(day=1)  # Đầu tháng
                if today.month == 12:
                    end_date = today.replace(year=today.year + 1, month=1, day=1) - timedelta(days=1)
                else:
                    end_date = today.replace(month=today.month + 1, day=1) - timedelta(days=1)
            else:
                start_date = today - timedelta(days=7)  # 7 ngày trước
                end_date = today
            
            start_date_str = start_date.strftime('%Y-%m-%d')
            end_date_str = end_date.strftime('%Y-%m-%d')
        
        # Build query
        query = db.session.query(Attendance, Employee).join(Employee)
        
        # Filter by date range
        try:
            start_date = datetime.strptime(start_date_str, '%Y-%m-%d').date()
            query = query.filter(Attendance.timestamp >= start_date)
        except ValueError:
            return jsonify({'error': 'Định dạng start_date không hợp lệ (YYYY-MM-DD)'}), 400
        
        try:
            end_date = datetime.strptime(end_date_str, '%Y-%m-%d').date()
            end_datetime = datetime.combine(end_date, datetime.max.time())
            query = query.filter(Attendance.timestamp <= end_datetime)
        except ValueError:
            return jsonify({'error': 'Định dạng end_date không hợp lệ (YYYY-MM-DD)'}), 400
        
        # Filter by department
        if department:
            query = query.filter(Employee.department == department)
        
        # Filter by specific employee
        if employee_id:
            try:
                emp_id = int(employee_id)
                query = query.filter(Employee.id == emp_id)
            except ValueError:
                return jsonify({'error': 'employee_id phải là số'}), 400
        
        # Order by department, employee, then timestamp
        query = query.order_by(Employee.department, Employee.full_name, Attendance.timestamp)
        
        # Get total count for pagination info
        total_count = query.count()
        
        # Apply pagination
        offset = (page - 1) * per_page
        results = query.offset(offset).limit(per_page).all()
        
        # Group data by employee and date for better organization
        grouped_data = {}
        
        for attendance, employee in results:
            emp_key = f"{employee.department}_{employee.id}"
            date_key = attendance.timestamp.date()
            
            if emp_key not in grouped_data:
                grouped_data[emp_key] = {
                    'employee': employee,
                    'dates': {}
                }
            
            if date_key not in grouped_data[emp_key]['dates']:
                grouped_data[emp_key]['dates'][date_key] = {
                    'check_ins': [],
                    'check_outs': []
                }
            
            if attendance.type == 'check-in':
                grouped_data[emp_key]['dates'][date_key]['check_ins'].append(attendance)
            else:
                grouped_data[emp_key]['dates'][date_key]['check_outs'].append(attendance)
        
        # Create Excel workbook
        wb = Workbook()
        ws = wb.active
        ws.title = "Báo cáo chấm công"
        
        # Define styles
        title_font = Font(bold=True, size=16, color="FFFFFF")
        title_fill = PatternFill(start_color="2F5597", end_color="2F5597", fill_type="solid")
        
        header_font = Font(bold=True, size=12, color="FFFFFF")
        header_fill = PatternFill(start_color="366092", end_color="366092", fill_type="solid")
        
        dept_header_font = Font(bold=True, size=11, color="000000")
        dept_header_fill = PatternFill(start_color="DCE6F1", end_color="DCE6F1", fill_type="solid")
        
        border = Border(
            left=Side(style='thin'), right=Side(style='thin'), 
            top=Side(style='thin'), bottom=Side(style='thin')
        )
        center_alignment = Alignment(horizontal='center', vertical='center')
        left_alignment = Alignment(horizontal='left', vertical='center')
        
        # Write title
        ws.merge_cells('A1:J1')
        title_cell = ws['A1']
        title_cell.value = f"BÁO CÁO CHẤM CÔNG ({start_date_str} đến {end_date_str})"
        title_cell.font = title_font
        title_cell.fill = title_fill
        title_cell.alignment = center_alignment
        title_cell.border = border
        
        # Write pagination info
        ws.merge_cells('A2:J2')
        pagination_cell = ws['A2']
        pagination_cell.value = f"Trang {page} - Hiển thị {len(results)} / {total_count} bản ghi - Loại: {export_type.upper()}"
        pagination_cell.font = Font(size=10, italic=True)
        pagination_cell.alignment = center_alignment
        pagination_cell.border = border
        
        # Column headers
        headers = [
            'STT', 'Phòng ban', 'Mã NV', 'Họ tên', 'Ngày', 
            'Giờ vào đầu tiên', 'Giờ ra cuối cùng', 'Tổng giờ làm', 
            'Số lần vào/ra', 'Ghi chú'
        ]
        
        for col, header in enumerate(headers, 1):
            cell = ws.cell(row=4, column=col, value=header)
            cell.font = header_font
            cell.fill = header_fill
            cell.border = border
            cell.alignment = center_alignment
        
        # Write data
        row = 5
        stt = (page - 1) * per_page + 1
        
        # Group by department
        dept_groups = {}
        for emp_key, emp_data in grouped_data.items():
            dept = emp_data['employee'].department
            if dept not in dept_groups:
                dept_groups[dept] = []
            dept_groups[dept].append((emp_key, emp_data))
        
        for dept_name in sorted(dept_groups.keys()):
            # Department header row
            ws.merge_cells(f'A{row}:J{row}')
            dept_cell = ws.cell(row=row, column=1, value=f"PHÒNG BAN: {dept_name.upper()}")
            dept_cell.font = dept_header_font
            dept_cell.fill = dept_header_fill
            dept_cell.border = border
            dept_cell.alignment = center_alignment
            row += 1
            
            # Sort employees by name within department
            dept_employees = sorted(dept_groups[dept_name], 
                                  key=lambda x: x[1]['employee'].full_name)
            
            for emp_key, emp_data in dept_employees:
                employee = emp_data['employee']
                dates_data = emp_data['dates']
                
                if not dates_data:  # Skip if no attendance data
                    continue
                
                # Process each date for this employee
                for date_key in sorted(dates_data.keys()):
                    date_data = dates_data[date_key]
                    check_ins = sorted(date_data['check_ins'], key=lambda x: x.timestamp)
                    check_outs = sorted(date_data['check_outs'], key=lambda x: x.timestamp)
                    
                    # Calculate working hours
                    working_hours = "--:--"
                    if check_ins and check_outs:
                        first_in = check_ins[0].timestamp
                        last_out = check_outs[-1].timestamp
                        time_diff = last_out - first_in
                        hours = int(time_diff.total_seconds() // 3600)
                        minutes = int((time_diff.total_seconds() % 3600) // 60)
                        working_hours = f"{hours:02d}:{minutes:02d}"
                    
                    # Prepare check-in/out summary
                    in_out_count = f"{len(check_ins)}/{len(check_outs)}"
                    
                    # Generate notes
                    notes = []
                    if len(check_ins) > 1:
                        notes.append(f"Vào {len(check_ins)} lần")
                    if len(check_outs) > 1:
                        notes.append(f"Ra {len(check_outs)} lần")
                    if not check_ins:
                        notes.append("Chưa chấm vào")
                    if not check_outs:
                        notes.append("Chưa chấm ra")
                    if len(check_ins) != len(check_outs):
                        notes.append("Không đồng bộ vào/ra")
                    
                    # Write row data
                    row_data = [
                        stt,  # STT
                        employee.department,  # Phòng ban
                        employee.employee_code,  # Mã NV
                        employee.full_name,  # Họ tên
                        date_key.strftime('%d/%m/%Y'),  # Ngày
                        format_vietnam_time(check_ins[0].timestamp, '%H:%M:%S') if check_ins else '--:--:--',  # Giờ vào đầu tiên
                        format_vietnam_time(check_outs[-1].timestamp, '%H:%M:%S') if check_outs else '--:--:--',  # Giờ ra cuối cùng
                        working_hours,  # Tổng giờ làm
                        in_out_count,  # Số lần vào/ra
                        ', '.join(notes) if notes else 'Bình thường'  # Ghi chú
                    ]
                    
                    for col, value in enumerate(row_data, 1):
                        cell = ws.cell(row=row, column=col, value=value)
                        cell.border = border
                        if col <= 4:  # Align left for text columns
                            cell.alignment = left_alignment
                        else:  # Center for time and number columns
                            cell.alignment = center_alignment
                    
                    row += 1
                    stt += 1
            
            # Add empty row between departments
            row += 1
        
        # Auto-adjust column widths
        column_widths = {
            'A': 8,   # STT
            'B': 20,  # Phòng ban
            'C': 12,  # Mã NV
            'D': 25,  # Họ tên
            'E': 12,  # Ngày
            'F': 15,  # Giờ vào
            'G': 15,  # Giờ ra
            'H': 12,  # Tổng giờ
            'I': 12,  # Số lần
            'J': 30   # Ghi chú
        }
        
        for col_letter, width in column_widths.items():
            ws.column_dimensions[col_letter].width = width
        
        # Create response
        output = io.BytesIO()
        wb.save(output)
        output.seek(0)
        
        # Generate filename with Vietnam timezone
        timestamp = vietnam_now_naive().strftime('%Y%m%d_%H%M%S')
        page_suffix = f"_Trang{page}" if page > 1 else ""
        type_suffix = f"_{export_type.capitalize()}"
        filename = f"BaoCao_ChamCong{type_suffix}{page_suffix}_{timestamp}.xlsx"
        
        response = make_response(output.getvalue())
        response.headers['Content-Type'] = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        response.headers['Content-Disposition'] = f'attachment; filename={filename}'
        
        return response
        
    except Exception as e:
        return jsonify({'error': f'Lỗi khi xuất báo cáo Excel: {str(e)}'}), 500

