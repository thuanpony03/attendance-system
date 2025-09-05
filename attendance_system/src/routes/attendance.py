from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from datetime import datetime, date
from src.models.user import db
from src.models.employee import Employee
from src.models.attendance import Attendance
from src.utils.timezone_utils import vietnam_now_naive

attendance_bp = Blueprint('attendance', __name__)

@attendance_bp.route('/attendance', methods=['POST'])
@jwt_required()
def record_attendance():
    """Ghi nhận chấm công"""
    try:
        current_user_id = int(get_jwt_identity())
        claims = get_jwt()
        user_type = claims.get('type')
        
        # Chỉ nhân viên mới có thể chấm công
        if user_type != 'employee':
            return jsonify({'error': 'Chỉ nhân viên mới có thể chấm công'}), 403
        
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['type', 'latitude', 'longitude', 'qr_data']
        for field in required_fields:
            if field not in data:
                return jsonify({'error': f'Thiếu trường {field}'}), 400
        
        # Validate attendance type
        if data['type'] not in ['check-in', 'check-out']:
            return jsonify({'error': 'Loại chấm công không hợp lệ'}), 400
        
        # Lấy thông tin nhân viên
        employee = Employee.query.get(current_user_id)
        if not employee:
            return jsonify({'error': 'Không tìm thấy thông tin nhân viên'}), 404
        
        # Kiểm tra QR code (có thể kiểm tra với employee.qr_code_data hoặc location-based)
        # Ở đây tôi sẽ làm đơn giản, chỉ kiểm tra QR data không rỗng
        if not data['qr_data']:
            return jsonify({'error': 'Mã QR không hợp lệ'}), 400
        
        # Tạo bản ghi chấm công
        attendance = Attendance(
            employee_id=employee.id,
            timestamp=vietnam_now_naive(),
            type=data['type'],
            latitude=float(data['latitude']),
            longitude=float(data['longitude']),
            qr_data=data['qr_data']
        )
        
        db.session.add(attendance)
        db.session.commit()
        
        return jsonify({
            'message': f'Chấm công {data["type"]} thành công',
            'attendance': attendance.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@attendance_bp.route('/attendance/history', methods=['GET'])
@jwt_required()
def get_attendance_history():
    """Lấy lịch sử chấm công"""
    try:
        current_user_id = int(get_jwt_identity())
        claims = get_jwt()
        user_type = claims.get('type')
        
        # Chỉ nhân viên mới có thể xem lịch sử chấm công của mình
        if user_type != 'employee':
            return jsonify({'error': 'Chỉ nhân viên mới có thể xem lịch sử chấm công'}), 403
        
        # Lấy tham số query
        start_date_str = request.args.get('start_date')
        end_date_str = request.args.get('end_date')
        
        # Build query
        query = Attendance.query.filter_by(employee_id=current_user_id)
        
        # Filter by date range if provided
        if start_date_str:
            try:
                start_date = datetime.strptime(start_date_str, '%Y-%m-%d').date()
                query = query.filter(Attendance.timestamp >= start_date)
            except ValueError:
                return jsonify({'error': 'Định dạng start_date không hợp lệ (YYYY-MM-DD)'}), 400
        
        if end_date_str:
            try:
                end_date = datetime.strptime(end_date_str, '%Y-%m-%d').date()
                # Add one day to include the end date
                end_datetime = datetime.combine(end_date, datetime.max.time())
                query = query.filter(Attendance.timestamp <= end_datetime)
            except ValueError:
                return jsonify({'error': 'Định dạng end_date không hợp lệ (YYYY-MM-DD)'}), 400
        
        # Order by timestamp descending
        attendances = query.order_by(Attendance.timestamp.desc()).all()
        
        return jsonify({
            'attendances': [att.to_dict() for att in attendances]
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@attendance_bp.route('/attendance/today', methods=['GET'])
@jwt_required()
def get_today_attendance():
    """Lấy chấm công hôm nay của nhân viên"""
    try:
        current_user_id = int(get_jwt_identity())
        claims = get_jwt()
        user_type = claims.get('type')
        
        if user_type != 'employee':
            return jsonify({'error': 'Chỉ nhân viên mới có thể xem chấm công'}), 403
        
        # Lấy chấm công hôm nay
        today = date.today()
        today_start = datetime.combine(today, datetime.min.time())
        today_end = datetime.combine(today, datetime.max.time())
        
        attendances = Attendance.query.filter(
            Attendance.employee_id == current_user_id,
            Attendance.timestamp >= today_start,
            Attendance.timestamp <= today_end
        ).order_by(Attendance.timestamp.asc()).all()
        
        return jsonify({
            'today_attendances': [att.to_dict() for att in attendances]
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

