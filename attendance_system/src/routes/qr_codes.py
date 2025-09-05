from flask import Blueprint, request, jsonify, send_file
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
import qrcode
import io
import base64
from PIL import Image
import os
from src.models.user import db
from src.models.employee import Employee

qr_bp = Blueprint('qr_codes', __name__)

@qr_bp.route('/qr/generate/<int:employee_id>', methods=['POST'])
@jwt_required()
def generate_qr_code(employee_id):
    """Tạo QR code cho nhân viên (chỉ HR)"""
    try:
        current_user_id = int(get_jwt_identity())
        claims = get_jwt()
        user_type = claims.get('type')
        
        # Chỉ HR mới có thể tạo QR code
        if user_type != 'hr':
            return jsonify({'error': 'Chỉ HR mới có thể tạo QR code'}), 403
        
        # Lấy thông tin nhân viên
        employee = Employee.query.get(employee_id)
        if not employee:
            return jsonify({'error': 'Không tìm thấy nhân viên'}), 404
        
        # Tạo dữ liệu QR code
        qr_data = f"EMP_{employee.employee_code}_QR"
        
        # Cập nhật QR code data trong database
        employee.qr_code_data = qr_data
        db.session.commit()
        
        # Tạo QR code image
        qr = qrcode.QRCode(
            version=1,
            error_correction=qrcode.constants.ERROR_CORRECT_L,
            box_size=10,
            border=4,
        )
        qr.add_data(qr_data)
        qr.make(fit=True)
        
        # Tạo image
        img = qr.make_image(fill_color="black", back_color="white")
        
        # Convert to base64
        img_buffer = io.BytesIO()
        img.save(img_buffer, format='PNG')
        img_buffer.seek(0)
        img_base64 = base64.b64encode(img_buffer.getvalue()).decode()
        
        return jsonify({
            'message': 'QR code đã được tạo thành công',
            'qr_data': qr_data,
            'qr_image': f'data:image/png;base64,{img_base64}',
            'employee': {
                'id': employee.id,
                'employee_code': employee.employee_code,
                'full_name': employee.full_name,
                'department': employee.department
            }
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@qr_bp.route('/qr/employee/<int:employee_id>', methods=['GET'])
@jwt_required()
def get_employee_qr_code(employee_id):
    """Lấy QR code của nhân viên"""
    try:
        current_user_id = int(get_jwt_identity())
        claims = get_jwt()
        user_type = claims.get('type')
        
        # HR có thể xem tất cả, nhân viên chỉ xem của mình
        if user_type == 'employee':
            employee_code = claims.get('employee_code')
            employee = Employee.query.filter_by(employee_code=employee_code).first()
            if not employee or employee.id != employee_id:
                return jsonify({'error': 'Không có quyền truy cập'}), 403
        
        # Lấy thông tin nhân viên
        employee = Employee.query.get(employee_id)
        if not employee:
            return jsonify({'error': 'Không tìm thấy nhân viên'}), 404
        
        if not employee.qr_code_data:
            return jsonify({'error': 'Nhân viên chưa có QR code'}), 404
        
        # Tạo QR code image
        qr = qrcode.QRCode(
            version=1,
            error_correction=qrcode.constants.ERROR_CORRECT_L,
            box_size=10,
            border=4,
        )
        qr.add_data(employee.qr_code_data)
        qr.make(fit=True)
        
        # Tạo image
        img = qr.make_image(fill_color="black", back_color="white")
        
        # Convert to base64
        img_buffer = io.BytesIO()
        img.save(img_buffer, format='PNG')
        img_buffer.seek(0)
        img_base64 = base64.b64encode(img_buffer.getvalue()).decode()
        
        return jsonify({
            'qr_data': employee.qr_code_data,
            'qr_image': f'data:image/png;base64,{img_base64}',
            'employee': {
                'id': employee.id,
                'employee_code': employee.employee_code,
                'full_name': employee.full_name,
                'department': employee.department
            }
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@qr_bp.route('/qr/all', methods=['GET'])
@jwt_required()
def get_all_qr_codes():
    """Lấy danh sách tất cả QR codes (chỉ HR)"""
    try:
        current_user_id = int(get_jwt_identity())
        claims = get_jwt()
        user_type = claims.get('type')
        
        # Chỉ HR mới có thể xem tất cả QR codes
        if user_type != 'hr':
            return jsonify({'error': 'Chỉ HR mới có thể xem danh sách QR codes'}), 403
        
        # Lấy tất cả nhân viên
        employees = Employee.query.all()
        
        qr_codes = []
        for employee in employees:
            qr_codes.append({
                'employee_id': employee.id,
                'employee_code': employee.employee_code,
                'full_name': employee.full_name,
                'department': employee.department,
                'qr_code_data': employee.qr_code_data,
                'has_qr_code': bool(employee.qr_code_data)
            })
        
        return jsonify({
            'qr_codes': qr_codes,
            'total': len(qr_codes)
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@qr_bp.route('/qr/validate', methods=['POST'])
@jwt_required()
def validate_qr_code():
    """Validate QR code và vị trí"""
    try:
        current_user_id = int(get_jwt_identity())
        claims = get_jwt()
        user_type = claims.get('type')
        
        # Chỉ nhân viên mới có thể validate QR code
        if user_type != 'employee':
            return jsonify({'error': 'Chỉ nhân viên mới có thể sử dụng tính năng này'}), 403
        
        data = request.get_json()
        qr_data = data.get('qr_data')
        latitude = data.get('latitude')
        longitude = data.get('longitude')
        
        if not qr_data:
            return jsonify({'error': 'Thiếu dữ liệu QR code'}), 400
        
        if not latitude or not longitude:
            return jsonify({'error': 'Thiếu thông tin vị trí'}), 400
        
        # Lấy thông tin nhân viên hiện tại
        employee_code = claims.get('employee_code')
        employee = Employee.query.filter_by(employee_code=employee_code).first()
        
        if not employee:
            return jsonify({'error': 'Không tìm thấy thông tin nhân viên'}), 404
        
        # Kiểm tra QR code có khớp với nhân viên không
        if employee.qr_code_data != qr_data:
            return jsonify({'error': 'QR code không hợp lệ hoặc không thuộc về bạn'}), 400
        
        # Kiểm tra vị trí (giả sử công ty ở tọa độ cố định)
        # Tọa độ công ty mẫu (có thể config trong database)
        company_lat = 10.762622  # Tọa độ mẫu ở TP.HCM
        company_lng = 106.660172
        
        # Tính khoảng cách (đơn giản)
        import math
        
        def calculate_distance(lat1, lon1, lat2, lon2):
            # Haversine formula
            R = 6371000  # Earth radius in meters
            
            lat1_rad = math.radians(lat1)
            lat2_rad = math.radians(lat2)
            delta_lat = math.radians(lat2 - lat1)
            delta_lon = math.radians(lon2 - lon1)
            
            a = (math.sin(delta_lat/2) * math.sin(delta_lat/2) + 
                 math.cos(lat1_rad) * math.cos(lat2_rad) * 
                 math.sin(delta_lon/2) * math.sin(delta_lon/2))
            c = 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))
            
            return R * c
        
        distance = calculate_distance(latitude, longitude, company_lat, company_lng)
        max_distance = 100  # 100 meters radius
        
        location_valid = distance <= max_distance
        
        return jsonify({
            'valid': True,
            'qr_code_valid': True,
            'location_valid': location_valid,
            'distance_from_office': round(distance, 2),
            'max_allowed_distance': max_distance,
            'employee': {
                'id': employee.id,
                'employee_code': employee.employee_code,
                'full_name': employee.full_name
            },
            'message': 'QR code hợp lệ' + ('' if location_valid else f' nhưng bạn đang ở xa công ty {round(distance, 2)}m')
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

