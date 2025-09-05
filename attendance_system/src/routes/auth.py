from flask import Blueprint, request, jsonify
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity, get_jwt
from werkzeug.security import check_password_hash, generate_password_hash
from src.models.user import db
from src.models.employee import Employee
from src.models.hr_user import HRUser

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/login/employee', methods=['POST'])
def login_employee():
    """Đăng nhập cho nhân viên"""
    try:
        data = request.get_json()
        employee_code = data.get('employee_code')
        password = data.get('password')
        
        if not employee_code or not password:
            return jsonify({'error': 'Thiếu mã nhân viên hoặc mật khẩu'}), 400
        
        # Tìm nhân viên theo mã
        employee = Employee.query.filter_by(employee_code=employee_code).first()
        
        if not employee:
            return jsonify({'error': 'Mã nhân viên không tồn tại'}), 401
        
        # Kiểm tra mật khẩu (nếu có)
        if employee.password_hash and not check_password_hash(employee.password_hash, password):
            return jsonify({'error': 'Mật khẩu không đúng'}), 401
        
        # Tạo JWT token
        access_token = create_access_token(
            identity=str(employee.id),
            additional_claims={'type': 'employee', 'employee_code': employee.employee_code}
        )
        
        return jsonify({
            'access_token': access_token,
            'employee': employee.to_dict()
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@auth_bp.route('/login/hr', methods=['POST'])
def login_hr():
    """Đăng nhập cho HR"""
    try:
        data = request.get_json()
        username = data.get('username')
        password = data.get('password')
        
        if not username or not password:
            return jsonify({'error': 'Thiếu tên đăng nhập hoặc mật khẩu'}), 400
        
        # Tìm HR theo username
        hr_user = HRUser.query.filter_by(username=username).first()
        
        if not hr_user or not check_password_hash(hr_user.password_hash, password):
            return jsonify({'error': 'Tên đăng nhập hoặc mật khẩu không đúng'}), 401
        
        # Tạo JWT token
        access_token = create_access_token(
            identity=str(hr_user.id),
            additional_claims={'type': 'hr', 'username': hr_user.username}
        )
        
        return jsonify({
            'access_token': access_token,
            'hr_user': hr_user.to_dict()
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@auth_bp.route('/profile', methods=['GET'])
@jwt_required()
def get_profile():
    """Lấy thông tin profile của user hiện tại"""
    try:
        current_user_id = int(get_jwt_identity())
        claims = get_jwt()
        user_type = claims.get('type')
        
        if user_type == 'employee':
            employee = Employee.query.get(current_user_id)
            if employee:
                return jsonify({'profile': employee.to_dict(), 'type': 'employee'}), 200
        elif user_type == 'hr':
            hr_user = HRUser.query.get(current_user_id)
            if hr_user:
                return jsonify({'profile': hr_user.to_dict(), 'type': 'hr'}), 200
        
        return jsonify({'error': 'Không tìm thấy thông tin người dùng'}), 404
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@auth_bp.route('/auth/change-password', methods=['POST'])
@jwt_required()
def change_password():
    """Đổi mật khẩu cho nhân viên"""
    try:
        current_user_id = int(get_jwt_identity())
        claims = get_jwt()
        user_type = claims.get('type')
        
        data = request.get_json()
        old_password = data.get('old_password')
        new_password = data.get('new_password')
        
        if not old_password or not new_password:
            return jsonify({'error': 'Vui lòng nhập đầy đủ mật khẩu cũ và mật khẩu mới'}), 400
        
        if len(new_password) < 6:
            return jsonify({'error': 'Mật khẩu mới phải có ít nhất 6 ký tự'}), 400
        
        # Xác thực user hiện tại
        user = None
        if user_type == 'employee':
            user = Employee.query.get(current_user_id)
        elif user_type == 'hr':
            user = HRUser.query.get(current_user_id)
        
        if not user:
            return jsonify({'error': 'Không tìm thấy thông tin người dùng'}), 404
        
        # Kiểm tra mật khẩu cũ
        if not user.check_password(old_password):
            return jsonify({'error': 'Mật khẩu cũ không đúng'}), 400
        
        # Cập nhật mật khẩu mới
        user.set_password(new_password)
        db.session.commit()
        
        return jsonify({'message': 'Đổi mật khẩu thành công'}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

