from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from datetime import datetime, date
from src.models.user import db
from src.models.employee import Employee
from src.models.leave_request import LeaveRequest
from src.utils.timezone_utils import vietnam_now_naive

leave_bp = Blueprint('leave', __name__)

@leave_bp.route('/leave_requests', methods=['POST'])
@jwt_required()
def create_leave_request():
    """Tạo yêu cầu xin nghỉ"""
    try:
        current_user_id = int(get_jwt_identity())
        claims = get_jwt()
        user_type = claims.get('type')
        
        # Chỉ nhân viên mới có thể tạo yêu cầu xin nghỉ
        if user_type != 'employee':
            return jsonify({'error': 'Chỉ nhân viên mới có thể tạo yêu cầu xin nghỉ'}), 403
        
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['start_date', 'end_date', 'leave_type', 'reason']
        for field in required_fields:
            if field not in data:
                return jsonify({'error': f'Thiếu trường {field}'}), 400
        
        # Parse dates
        try:
            start_date = datetime.strptime(data['start_date'], '%Y-%m-%d').date()
            end_date = datetime.strptime(data['end_date'], '%Y-%m-%d').date()
        except ValueError:
            return jsonify({'error': 'Định dạng ngày không hợp lệ (YYYY-MM-DD)'}), 400
        
        # Validate date range
        if start_date > end_date:
            return jsonify({'error': 'Ngày bắt đầu không thể sau ngày kết thúc'}), 400
        
        if start_date < date.today():
            return jsonify({'error': 'Không thể xin nghỉ cho ngày trong quá khứ'}), 400
        
        # Tạo yêu cầu xin nghỉ
        leave_request = LeaveRequest(
            employee_id=current_user_id,
            start_date=start_date,
            end_date=end_date,
            leave_type=data['leave_type'],
            reason=data['reason'],
            status='pending'
        )
        
        db.session.add(leave_request)
        db.session.commit()
        
        return jsonify({
            'message': 'Yêu cầu xin nghỉ đã được gửi thành công',
            'leave_request': leave_request.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@leave_bp.route('/leave_requests', methods=['GET'])
@jwt_required()
def get_leave_requests():
    """Lấy danh sách yêu cầu xin nghỉ"""
    try:
        current_user_id = int(get_jwt_identity())
        claims = get_jwt()
        user_type = claims.get('type')
        
        if user_type == 'employee':
            # Nhân viên chỉ xem được yêu cầu của mình
            query = LeaveRequest.query.filter_by(employee_id=current_user_id)
        elif user_type == 'hr':
            # HR xem được tất cả yêu cầu
            query = LeaveRequest.query
            
            # Filter by status if provided
            status = request.args.get('status')
            if status:
                query = query.filter_by(status=status)
            
            # Filter by employee_id if provided
            employee_id = request.args.get('employee_id')
            if employee_id:
                try:
                    query = query.filter_by(employee_id=int(employee_id))
                except ValueError:
                    return jsonify({'error': 'employee_id không hợp lệ'}), 400
        else:
            return jsonify({'error': 'Không có quyền truy cập'}), 403
        
        # Filter by date range if provided
        start_date_str = request.args.get('start_date')
        end_date_str = request.args.get('end_date')
        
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
        
        # Order by requested_at descending
        leave_requests = query.order_by(LeaveRequest.requested_at.desc()).all()
        
        # Include employee information for HR
        result = []
        for lr in leave_requests:
            lr_dict = lr.to_dict()
            if user_type == 'hr':
                employee = Employee.query.get(lr.employee_id)
                if employee:
                    lr_dict['employee'] = employee.to_dict()
            result.append(lr_dict)
        
        return jsonify({
            'leave_requests': result
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@leave_bp.route('/leave_requests/<int:request_id>', methods=['PUT'])
@jwt_required()
def update_leave_request_status(request_id):
    """Cập nhật trạng thái yêu cầu xin nghỉ (chỉ HR)"""
    try:
        current_user_id = int(get_jwt_identity())
        claims = get_jwt()
        user_type = claims.get('type')
        
        # Chỉ HR mới có thể cập nhật trạng thái
        if user_type != 'hr':
            return jsonify({'error': 'Chỉ HR mới có thể duyệt yêu cầu xin nghỉ'}), 403
        
        data = request.get_json()
        
        if 'status' not in data:
            return jsonify({'error': 'Thiếu trường status'}), 400
        
        if data['status'] not in ['approved', 'rejected']:
            return jsonify({'error': 'Trạng thái không hợp lệ'}), 400
        
        # Tìm yêu cầu xin nghỉ
        leave_request = LeaveRequest.query.get(request_id)
        if not leave_request:
            return jsonify({'error': 'Không tìm thấy yêu cầu xin nghỉ'}), 404
        
        # Cập nhật trạng thái
        leave_request.status = data['status']
        leave_request.reviewed_by = current_user_id
        leave_request.reviewed_at = vietnam_now_naive()
        
        db.session.commit()
        
        return jsonify({
            'message': f'Yêu cầu xin nghỉ đã được {data["status"]}',
            'leave_request': leave_request.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

