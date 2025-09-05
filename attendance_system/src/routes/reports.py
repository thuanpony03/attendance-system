from flask import Blueprint, request, jsonify, make_response
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from datetime import datetime, date
import csv
import io
from src.models.user import db
from src.models.employee import Employee
from src.models.attendance import Attendance
from src.models.leave_request import LeaveRequest

reports_bp = Blueprint('reports', __name__)

@reports_bp.route('/reports/attendance', methods=['GET'])
@jwt_required()
def get_attendance_report():
    """Lấy báo cáo chấm công (chỉ HR)"""
    try:
        current_user_id = int(get_jwt_identity())
        claims = get_jwt()
        user_type = claims.get('type')
        
        # Chỉ HR mới có thể xem báo cáo
        if user_type != 'hr':
            return jsonify({'error': 'Chỉ HR mới có thể xem báo cáo'}), 403
        
        # Lấy tham số query
        start_date_str = request.args.get('start_date')
        end_date_str = request.args.get('end_date')
        department = request.args.get('department')
        employee_id = request.args.get('employee_id')
        
        # Build query
        query = db.session.query(Attendance, Employee).join(Employee)
        
        # Filter by date range
        if start_date_str:
            try:
                start_date = datetime.strptime(start_date_str, '%Y-%m-%d').date()
                query = query.filter(Attendance.timestamp >= start_date)
            except ValueError:
                return jsonify({'error': 'Định dạng start_date không hợp lệ (YYYY-MM-DD)'}), 400
        
        if end_date_str:
            try:
                end_date = datetime.strptime(end_date_str, '%Y-%m-%d').date()
                end_datetime = datetime.combine(end_date, datetime.max.time())
                query = query.filter(Attendance.timestamp <= end_datetime)
            except ValueError:
                return jsonify({'error': 'Định dạng end_date không hợp lệ (YYYY-MM-DD)'}), 400
        
        # Filter by department
        if department:
            query = query.filter(Employee.department == department)
        
        # Filter by employee_id
        if employee_id:
            try:
                query = query.filter(Employee.id == int(employee_id))
            except ValueError:
                return jsonify({'error': 'employee_id không hợp lệ'}), 400
        
        # Order by timestamp descending
        results = query.order_by(Attendance.timestamp.desc()).all()
        
        # Format results
        report_data = []
        for attendance, employee in results:
            report_data.append({
                'attendance': attendance.to_dict(),
                'employee': employee.to_dict()
            })
        
        return jsonify({
            'report_data': report_data,
            'total_records': len(report_data)
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@reports_bp.route('/reports/attendance/export', methods=['GET'])
@jwt_required()
def export_attendance_report():
    """Xuất báo cáo chấm công ra file CSV"""
    try:
        current_user_id = int(get_jwt_identity())
        claims = get_jwt()
        user_type = claims.get('type')
        
        # Chỉ HR mới có thể xuất báo cáo
        if user_type != 'hr':
            return jsonify({'error': 'Chỉ HR mới có thể xuất báo cáo'}), 403
        
        # Lấy tham số query (tương tự get_attendance_report)
        start_date_str = request.args.get('start_date')
        end_date_str = request.args.get('end_date')
        department = request.args.get('department')
        employee_id = request.args.get('employee_id')
        format_type = request.args.get('format', 'csv')  # Default to CSV
        
        # Build query (tương tự get_attendance_report)
        query = db.session.query(Attendance, Employee).join(Employee)
        
        if start_date_str:
            try:
                start_date = datetime.strptime(start_date_str, '%Y-%m-%d').date()
                query = query.filter(Attendance.timestamp >= start_date)
            except ValueError:
                return jsonify({'error': 'Định dạng start_date không hợp lệ (YYYY-MM-DD)'}), 400
        
        if end_date_str:
            try:
                end_date = datetime.strptime(end_date_str, '%Y-%m-%d').date()
                end_datetime = datetime.combine(end_date, datetime.max.time())
                query = query.filter(Attendance.timestamp <= end_datetime)
            except ValueError:
                return jsonify({'error': 'Định dạng end_date không hợp lệ (YYYY-MM-DD)'}), 400
        
        if department:
            query = query.filter(Employee.department == department)
        
        if employee_id:
            try:
                query = query.filter(Employee.id == int(employee_id))
            except ValueError:
                return jsonify({'error': 'employee_id không hợp lệ'}), 400
        
        results = query.order_by(Attendance.timestamp.desc()).all()
        
        # Create CSV
        output = io.StringIO()
        writer = csv.writer(output)
        
        # Write header
        writer.writerow([
            'Mã nhân viên', 'Tên nhân viên', 'Phòng ban', 'Chức vụ',
            'Thời gian', 'Loại chấm công', 'Vĩ độ', 'Kinh độ', 'Dữ liệu QR'
        ])
        
        # Write data
        for attendance, employee in results:
            writer.writerow([
                employee.employee_code,
                employee.full_name,
                employee.department or '',
                employee.position or '',
                attendance.timestamp.strftime('%Y-%m-%d %H:%M:%S') if attendance.timestamp else '',
                attendance.type,
                attendance.latitude,
                attendance.longitude,
                attendance.qr_data or ''
            ])
        
        # Create response
        output.seek(0)
        response = make_response(output.getvalue())
        response.headers['Content-Type'] = 'text/csv; charset=utf-8'
        response.headers['Content-Disposition'] = f'attachment; filename=attendance_report_{datetime.now().strftime("%Y%m%d_%H%M%S")}.csv'
        
        return response
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@reports_bp.route('/reports/leave', methods=['GET'])
@jwt_required()
def get_leave_report():
    """Lấy báo cáo xin nghỉ (chỉ HR)"""
    try:
        current_user_id = int(get_jwt_identity())
        claims = get_jwt()
        user_type = claims.get('type')
        
        # Chỉ HR mới có thể xem báo cáo
        if user_type != 'hr':
            return jsonify({'error': 'Chỉ HR mới có thể xem báo cáo'}), 403
        
        # Lấy tham số query
        start_date_str = request.args.get('start_date')
        end_date_str = request.args.get('end_date')
        department = request.args.get('department')
        employee_id = request.args.get('employee_id')
        status = request.args.get('status')
        
        # Build query
        query = db.session.query(LeaveRequest, Employee).join(Employee)
        
        # Filter by date range
        if start_date_str:
            try:
                start_date = datetime.strptime(start_date_str, '%Y-%m-%d').date()
                query = query.filter(LeaveRequest.start_date >= start_date)
            except ValueError:
                return jsonify({'error': 'Định dạng start_date không hợp lệ (YYYY-MM-DD)'}), 400
        
        if end_date_str:
            try:
                end_date = datetime.strptime(end_date_str, '%Y-%m-%d').date()
                query = query.filter(LeaveRequest.end_date <= end_date)
            except ValueError:
                return jsonify({'error': 'Định dạng end_date không hợp lệ (YYYY-MM-DD)'}), 400
        
        # Filter by department
        if department:
            query = query.filter(Employee.department == department)
        
        # Filter by employee_id
        if employee_id:
            try:
                query = query.filter(Employee.id == int(employee_id))
            except ValueError:
                return jsonify({'error': 'employee_id không hợp lệ'}), 400
        
        # Filter by status
        if status:
            query = query.filter(LeaveRequest.status == status)
        
        # Order by requested_at descending
        results = query.order_by(LeaveRequest.requested_at.desc()).all()
        
        # Format results
        report_data = []
        for leave_request, employee in results:
            report_data.append({
                'leave_request': leave_request.to_dict(),
                'employee': employee.to_dict()
            })
        
        return jsonify({
            'report_data': report_data,
            'total_records': len(report_data)
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@reports_bp.route('/reports/leave/export', methods=['GET'])
@jwt_required()
def export_leave_report():
    """Xuất báo cáo xin nghỉ ra file CSV"""
    try:
        current_user_id = int(get_jwt_identity())
        claims = get_jwt()
        user_type = claims.get('type')
        
        # Chỉ HR mới có thể xuất báo cáo
        if user_type != 'hr':
            return jsonify({'error': 'Chỉ HR mới có thể xuất báo cáo'}), 403
        
        # Lấy tham số query (tương tự get_leave_report)
        start_date_str = request.args.get('start_date')
        end_date_str = request.args.get('end_date')
        department = request.args.get('department')
        employee_id = request.args.get('employee_id')
        status = request.args.get('status')
        
        # Build query (tương tự get_leave_report)
        query = db.session.query(LeaveRequest, Employee).join(Employee)
        
        if start_date_str:
            try:
                start_date = datetime.strptime(start_date_str, '%Y-%m-%d').date()
                query = query.filter(LeaveRequest.start_date >= start_date)
            except ValueError:
                return jsonify({'error': 'Định dạng start_date không hợp lệ (YYYY-MM-DD)'}), 400
        
        if end_date_str:
            try:
                end_date = datetime.strptime(end_date_str, '%Y-%m-%d').date()
                query = query.filter(LeaveRequest.end_date <= end_date)
            except ValueError:
                return jsonify({'error': 'Định dạng end_date không hợp lệ (YYYY-MM-DD)'}), 400
        
        if department:
            query = query.filter(Employee.department == department)
        
        if employee_id:
            try:
                query = query.filter(Employee.id == int(employee_id))
            except ValueError:
                return jsonify({'error': 'employee_id không hợp lệ'}), 400
        
        if status:
            query = query.filter(LeaveRequest.status == status)
        
        results = query.order_by(LeaveRequest.requested_at.desc()).all()
        
        # Create CSV
        output = io.StringIO()
        writer = csv.writer(output)
        
        # Write header
        writer.writerow([
            'Mã nhân viên', 'Tên nhân viên', 'Phòng ban', 'Chức vụ',
            'Loại nghỉ', 'Ngày bắt đầu', 'Ngày kết thúc', 'Lý do',
            'Trạng thái', 'Ngày gửi yêu cầu', 'Ngày duyệt'
        ])
        
        # Write data
        for leave_request, employee in results:
            writer.writerow([
                employee.employee_code,
                employee.full_name,
                employee.department or '',
                employee.position or '',
                leave_request.leave_type,
                leave_request.start_date.strftime('%Y-%m-%d') if leave_request.start_date else '',
                leave_request.end_date.strftime('%Y-%m-%d') if leave_request.end_date else '',
                leave_request.reason or '',
                leave_request.status,
                leave_request.requested_at.strftime('%Y-%m-%d %H:%M:%S') if leave_request.requested_at else '',
                leave_request.reviewed_at.strftime('%Y-%m-%d %H:%M:%S') if leave_request.reviewed_at else ''
            ])
        
        # Create response
        output.seek(0)
        response = make_response(output.getvalue())
        response.headers['Content-Type'] = 'text/csv; charset=utf-8'
        response.headers['Content-Disposition'] = f'attachment; filename=leave_report_{datetime.now().strftime("%Y%m%d_%H%M%S")}.csv'
        
        return response
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

