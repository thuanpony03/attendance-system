from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from werkzeug.security import generate_password_hash
import secrets
import string
from src.models.user import User, db
from src.models.employee import Employee

user_bp = Blueprint('user', __name__)

@user_bp.route('/users', methods=['GET'])
def get_users():
    users = User.query.all()
    return jsonify([user.to_dict() for user in users])

@user_bp.route('/users', methods=['POST'])
def create_user():
    
    data = request.json
    user = User(username=data['username'], email=data['email'])
    db.session.add(user)
    db.session.commit()
    return jsonify(user.to_dict()), 201

@user_bp.route('/users/<int:user_id>', methods=['GET'])
def get_user(user_id):
    user = User.query.get_or_404(user_id)
    return jsonify(user.to_dict())

@user_bp.route('/users/<int:user_id>', methods=['PUT'])
def update_user(user_id):
    user = User.query.get_or_404(user_id)
    data = request.json
    user.username = data.get('username', user.username)
    user.email = data.get('email', user.email)
    db.session.commit()
    return jsonify(user.to_dict())

@user_bp.route('/users/<int:user_id>', methods=['DELETE'])
def delete_user(user_id):
    user = User.query.get_or_404(user_id)
    db.session.delete(user)
    db.session.commit()
    return '', 204


# Employee Management Endpoints
@user_bp.route('/employees', methods=['GET'])
@jwt_required()
def get_employees():
    """Lấy danh sách tất cả nhân viên (chỉ HR)"""
    try:
        claims = get_jwt()
        user_type = claims.get('type')
        
        if user_type != 'hr':
            return jsonify({'error': 'Chỉ HR mới có thể xem danh sách nhân viên'}), 403
        
        # Lấy tham số phân trang
        page = int(request.args.get('page', 1))
        per_page = int(request.args.get('per_page', 20))
        search = request.args.get('search', '')
        department = request.args.get('department', '')
        
        # Build query
        query = Employee.query
        
        # Tìm kiếm theo tên hoặc mã nhân viên
        if search:
            query = query.filter(
                db.or_(
                    Employee.full_name.contains(search),
                    Employee.employee_code.contains(search)
                )
            )
        
        # Lọc theo phòng ban
        if department:
            query = query.filter(Employee.department == department)
        
        # Phân trang
        employees = query.paginate(
            page=page, 
            per_page=per_page, 
            error_out=False
        )
        
        # Lấy danh sách phòng ban để filter
        departments = db.session.query(Employee.department.distinct()).filter(
            Employee.department.isnot(None)
        ).all()
        department_list = [dept[0] for dept in departments if dept[0]]
        
        return jsonify({
            'employees': [emp.to_dict() for emp in employees.items],
            'pagination': {
                'page': page,
                'per_page': per_page,
                'total': employees.total,
                'pages': employees.pages,
                'has_next': employees.has_next,
                'has_prev': employees.has_prev
            },
            'departments': sorted(department_list)
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@user_bp.route('/employees', methods=['POST'])
@jwt_required()
def create_employee():
    """Tạo nhân viên mới (chỉ HR)"""
    try:
        claims = get_jwt()
        user_type = claims.get('type')
        
        if user_type != 'hr':
            return jsonify({'error': 'Chỉ HR mới có thể tạo nhân viên mới'}), 403
        
        data = request.json
        
        # Validate required fields
        required_fields = ['full_name', 'department', 'position']
        for field in required_fields:
            if not data.get(field):
                return jsonify({'error': f'Trường {field} là bắt buộc'}), 400
        
        # Generate employee code if not provided
        employee_code = data.get('employee_code')
        if not employee_code:
            # Auto generate: NV + department prefix + sequential number
            dept_prefix = data['department'][:2].upper()
            last_employee = Employee.query.filter(
                Employee.employee_code.like(f'{dept_prefix}%')
            ).order_by(Employee.employee_code.desc()).first()
            
            if last_employee:
                try:
                    last_num = int(last_employee.employee_code[2:])
                    new_num = last_num + 1
                except:
                    new_num = 1
            else:
                new_num = 1
            
            employee_code = f"{dept_prefix}{new_num:03d}"
        
        # Check if employee code already exists
        if Employee.query.filter_by(employee_code=employee_code).first():
            return jsonify({'error': f'Mã nhân viên {employee_code} đã tồn tại'}), 400
        
        # Generate QR code data (unique)
        qr_code_data = f"EMP_{employee_code}_{secrets.token_hex(8)}"
        
        # Generate default password
        default_password = ''.join(secrets.choice(string.ascii_letters + string.digits) for _ in range(8))
        password_hash = generate_password_hash(default_password)
        
        # Create new employee
        employee = Employee(
            employee_code=employee_code,
            full_name=data['full_name'],
            department=data['department'],
            position=data['position'],
            qr_code_data=qr_code_data,
            password_hash=password_hash
        )
        
        db.session.add(employee)
        db.session.commit()
        
        # Return employee info with default password (only once)
        result = employee.to_dict()
        result['default_password'] = default_password
        result['message'] = f'Tạo nhân viên thành công. Mật khẩu mặc định: {default_password}'
        
        return jsonify(result), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Lỗi khi tạo nhân viên: {str(e)}'}), 500


@user_bp.route('/employees/<int:employee_id>', methods=['GET'])
@jwt_required()
def get_employee(employee_id):
    """Lấy thông tin chi tiết nhân viên"""
    try:
        claims = get_jwt()
        user_type = claims.get('type')
        current_user_id = int(get_jwt_identity())
        
        # HR có thể xem tất cả, nhân viên chỉ xem thông tin của mình
        if user_type == 'hr':
            employee = Employee.query.get_or_404(employee_id)
        elif user_type == 'employee':
            if current_user_id != employee_id:
                return jsonify({'error': 'Bạn chỉ có thể xem thông tin của chính mình'}), 403
            employee = Employee.query.get_or_404(employee_id)
        else:
            return jsonify({'error': 'Không có quyền truy cập'}), 403
        
        return jsonify(employee.to_dict())
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@user_bp.route('/employees/<int:employee_id>', methods=['PUT'])
@jwt_required()
def update_employee(employee_id):
    """Cập nhật thông tin nhân viên (chỉ HR)"""
    try:
        claims = get_jwt()
        user_type = claims.get('type')
        
        if user_type != 'hr':
            return jsonify({'error': 'Chỉ HR mới có thể cập nhật thông tin nhân viên'}), 403
        
        employee = Employee.query.get_or_404(employee_id)
        data = request.json
        
        # Update fields
        if 'full_name' in data:
            employee.full_name = data['full_name']
        if 'department' in data:
            employee.department = data['department']
        if 'position' in data:
            employee.position = data['position']
        if 'employee_code' in data:
            # Check if new employee code already exists
            if data['employee_code'] != employee.employee_code:
                existing = Employee.query.filter_by(employee_code=data['employee_code']).first()
                if existing:
                    return jsonify({'error': f'Mã nhân viên {data["employee_code"]} đã tồn tại'}), 400
                employee.employee_code = data['employee_code']
        
        # Reset password if requested
        if data.get('reset_password'):
            new_password = ''.join(secrets.choice(string.ascii_letters + string.digits) for _ in range(8))
            employee.password_hash = generate_password_hash(new_password)
            
            db.session.commit()
            
            result = employee.to_dict()
            result['new_password'] = new_password
            result['message'] = f'Cập nhật thành công. Mật khẩu mới: {new_password}'
            return jsonify(result)
        
        db.session.commit()
        return jsonify(employee.to_dict())
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Lỗi khi cập nhật nhân viên: {str(e)}'}), 500


@user_bp.route('/employees/<int:employee_id>', methods=['DELETE'])
@jwt_required()
def delete_employee(employee_id):
    """Xóa nhân viên (chỉ HR)"""
    try:
        claims = get_jwt()
        user_type = claims.get('type')
        
        if user_type != 'hr':
            return jsonify({'error': 'Chỉ HR mới có thể xóa nhân viên'}), 403
        
        employee = Employee.query.get_or_404(employee_id)
        
        # Check if employee has attendance records
        from src.models.attendance import Attendance
        attendance_count = Attendance.query.filter_by(employee_id=employee_id).count()
        
        if attendance_count > 0:
            return jsonify({
                'error': f'Không thể xóa nhân viên {employee.full_name} vì đã có {attendance_count} bản ghi chấm công'
            }), 400
        
        db.session.delete(employee)
        db.session.commit()
        
        return jsonify({'message': f'Đã xóa nhân viên {employee.full_name} thành công'}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Lỗi khi xóa nhân viên: {str(e)}'}), 500
