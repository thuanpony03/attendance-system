from flask import Blueprint, request, jsonify, send_file
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
import qrcode
import io
import base64
import os
from werkzeug.utils import secure_filename
from src.models.user import db
from src.models.employee import Employee
from src.models.attendance import Attendance
from datetime import datetime
from src.utils.timezone_utils import vietnam_now_naive
import math

company_qr_bp = Blueprint('company_qr', __name__)

# QR code chung cho toàn bộ công ty
COMPANY_QR_DATA = "COMPANY_ATTENDANCE_QR_2025"

@company_qr_bp.route('/company-qr/generate', methods=['POST'])
@jwt_required()
def generate_company_qr():
    """Tạo QR code chung cho công ty"""
    try:
        claims = get_jwt()
        user_type = claims.get('type')
        
        # Chỉ HR mới có thể tạo QR code
        if user_type != 'hr':
            return jsonify({'error': 'Chỉ HR mới có thể tạo QR code'}), 403
        
        # Tạo QR code
        qr = qrcode.QRCode(
            version=1,
            error_correction=qrcode.constants.ERROR_CORRECT_L,
            box_size=10,
            border=4,
        )
        qr.add_data(COMPANY_QR_DATA)
        qr.make(fit=True)
        
        # Tạo image
        img = qr.make_image(fill_color="black", back_color="white")
        
        # Convert to base64
        img_buffer = io.BytesIO()
        img.save(img_buffer, format='PNG')
        img_buffer.seek(0)
        img_base64 = base64.b64encode(img_buffer.getvalue()).decode()
        
        return jsonify({
            'qr_data': COMPANY_QR_DATA,
            'qr_image': f'data:image/png;base64,{img_base64}',
            'message': 'QR code công ty đã được tạo thành công'
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@company_qr_bp.route('/company-qr/download', methods=['GET'])
@jwt_required()
def download_company_qr():
    """Tải QR code công ty về máy"""
    try:
        claims = get_jwt()
        user_type = claims.get('type')
        
        # Chỉ HR mới có thể tải QR code
        if user_type != 'hr':
            return jsonify({'error': 'Chỉ HR mới có thể tải QR code'}), 403
        
        # Tạo QR code
        qr = qrcode.QRCode(
            version=1,
            error_correction=qrcode.constants.ERROR_CORRECT_L,
            box_size=10,
            border=4,
        )
        qr.add_data(COMPANY_QR_DATA)
        qr.make(fit=True)
        
        # Tạo image
        img = qr.make_image(fill_color="black", back_color="white")
        
        # Save to BytesIO
        img_buffer = io.BytesIO()
        img.save(img_buffer, format='PNG')
        img_buffer.seek(0)
        
        return send_file(
            img_buffer,
            mimetype='image/png',
            as_attachment=True,
            download_name='company_qr_code.png'
        )
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@company_qr_bp.route('/company-qr/validate', methods=['POST'])
@jwt_required()
def validate_company_qr():
    """Validate QR code chung và ghi nhận chấm công"""
    try:
        current_user_id = int(get_jwt_identity())
        claims = get_jwt()
        user_type = claims.get('type')
        
        # Chỉ nhân viên mới có thể chấm công
        if user_type != 'employee':
            return jsonify({'error': 'Chỉ nhân viên mới có thể chấm công'}), 403
        
        data = request.get_json()
        qr_data = data.get('qr_data')
        latitude = data.get('latitude')
        longitude = data.get('longitude')
        attendance_type = data.get('type', 'check-in')  # 'check-in' hoặc 'check-out'
        
        # Validate QR data
        if qr_data != COMPANY_QR_DATA:
            return jsonify({'error': 'Mã QR không hợp lệ'}), 400
        
        # Validate GPS coordinates
        if not latitude or not longitude:
            return jsonify({'error': 'Không thể lấy vị trí GPS'}), 400
        
        # Kiểm tra khoảng cách từ công ty (tọa độ thực tế của công ty)
        company_lat = 10.791472  # Tọa độ công ty thực tế
        company_lng = 106.688597
        
        distance = calculate_distance(latitude, longitude, company_lat, company_lng)
        max_distance = 1000  # 1000 meters = 1km
        
        if distance > max_distance:
            return jsonify({
                'error': f'Bạn đang ở quá xa công ty ({distance:.0f}m). Vui lòng đến gần hơn để chấm công (tối đa {max_distance}m).',
                'distance': distance,
                'max_distance': max_distance
            }), 400
        
        # Lấy thông tin nhân viên
        employee = Employee.query.get(current_user_id)
        if not employee:
            return jsonify({'error': 'Không tìm thấy thông tin nhân viên'}), 404
        
        # Ghi nhận chấm công
        attendance = Attendance(
            employee_id=current_user_id,
            timestamp=vietnam_now_naive(),
            type=attendance_type,
            latitude=latitude,
            longitude=longitude,
            qr_data=qr_data
        )
        
        db.session.add(attendance)
        db.session.commit()
        
        return jsonify({
            'message': f'Chấm công {attendance_type} thành công',
            'employee_name': employee.full_name,
            'timestamp': attendance.timestamp.isoformat(),
            'type': attendance_type,
            'distance': distance
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@company_qr_bp.route('/company-qr/attendance-with-photo', methods=['POST'])
@jwt_required()
def submit_attendance_with_photo():
    """Ghi nhận chấm công với ảnh xác nhận"""
    try:
        current_user_id = int(get_jwt_identity())
        claims = get_jwt()
        user_type = claims.get('type')
        
        # Chỉ nhân viên mới có thể chấm công
        if user_type != 'employee':
            return jsonify({'error': 'Chỉ nhân viên mới có thể chấm công'}), 403
        
        # Lấy dữ liệu từ form
        qr_data = request.form.get('qr_data')
        latitude = request.form.get('latitude')
        longitude = request.form.get('longitude')
        attendance_type = request.form.get('type')
        
        if not all([qr_data, latitude, longitude, attendance_type]):
            return jsonify({'error': 'Thiếu thông tin bắt buộc'}), 400
        
        # Validate attendance type
        if attendance_type not in ['check-in', 'check-out']:
            return jsonify({'error': 'Loại chấm công không hợp lệ'}), 400
        
        # Kiểm tra QR code
        if qr_data != COMPANY_QR_DATA:
            return jsonify({'error': 'Mã QR không hợp lệ'}), 400
        
        # Lấy thông tin nhân viên
        employee = Employee.query.get(current_user_id)
        if not employee:
            return jsonify({'error': 'Không tìm thấy thông tin nhân viên'}), 404
        
        # Kiểm tra vị trí
        company_lat = 10.791472  # Tọa độ công ty thực tế  
        company_lng = 106.688597
        
        distance = calculate_distance(
            float(latitude), float(longitude),
            company_lat, company_lng
        )
        
        max_distance = 1000  # 1000 meters = 1km
        if distance > max_distance:
            return jsonify({
                'error': f'Bạn đang cách công ty {distance:.0f}m. Vui lòng đến gần hơn (tối đa {max_distance}m)'
            }), 400
        
        # Xử lý ảnh nếu có
        photo_filename = None
        if 'photo' in request.files:
            photo = request.files['photo']
            if photo and photo.filename != '':
                # Tạo thư mục lưu ảnh nếu chưa có
                upload_folder = 'uploads/attendance_photos'
                os.makedirs(upload_folder, exist_ok=True)
                
                # Tạo tên file an toàn với múi giờ Việt Nam
                timestamp = vietnam_now_naive().strftime('%Y%m%d_%H%M%S')
                filename = f"{employee.employee_code}_{attendance_type}_{timestamp}.jpg"
                photo_filename = secure_filename(filename)
                
                # Lưu ảnh
                photo_path = os.path.join(upload_folder, photo_filename)
                photo.save(photo_path)
        
        # Tạo bản ghi chấm công
        attendance = Attendance(
            employee_id=current_user_id,
            timestamp=vietnam_now_naive(),
            type=attendance_type,
            latitude=float(latitude),
            longitude=float(longitude),
            qr_data=qr_data,
            photo_filename=photo_filename  # Thêm trường này nếu có trong model
        )
        
        db.session.add(attendance)
        db.session.commit()
        
        return jsonify({
            'message': f'Chấm công {attendance_type} thành công',
            'employee_name': employee.full_name,
            'timestamp': attendance.timestamp.isoformat(),
            'type': attendance_type,
            'distance': distance,
            'photo_saved': photo_filename is not None
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

def calculate_distance(lat1, lon1, lat2, lon2):
    """Tính khoảng cách giữa 2 điểm GPS bằng công thức Haversine"""
    # Convert latitude and longitude from degrees to radians
    lat1, lon1, lat2, lon2 = map(math.radians, [lat1, lon1, lat2, lon2])
    
    # Haversine formula
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    a = math.sin(dlat/2)**2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon/2)**2
    c = 2 * math.asin(math.sqrt(a))
    
    # Radius of earth in meters
    r = 6371000
    
    return c * r

@company_qr_bp.route('/company-qr/info', methods=['GET'])
def get_company_qr_info():
    """Lấy thông tin về QR code công ty (không cần auth)"""
    return jsonify({
        'qr_data': COMPANY_QR_DATA,
        'description': 'Mã QR chấm công chung của công ty',
        'usage': 'Quét mã này để chấm công vào/ra làm'
    })

