"""
Script để khởi tạo dữ liệu mẫu cho hệ thống chấm công
"""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from werkzeug.security import generate_password_hash
from src.models.user import db
from src.models.employee import Employee
from src.models.hr_user import HRUser
from src.main import app

def init_sample_data():
    """Khởi tạo dữ liệu mẫu"""
    with app.app_context():
        # Tạo bảng nếu chưa có
        db.create_all()
        
        # Tạo HR user mẫu
        if not HRUser.query.filter_by(username='admin').first():
            hr_admin = HRUser(
                username='admin',
                password_hash=generate_password_hash('admin123'),
                full_name='Quản trị viên HR',
                email='hr@company.com'
            )
            db.session.add(hr_admin)
            print("Đã tạo tài khoản HR: admin / admin123")
        
        # Tạo nhân viên mẫu
        sample_employees = [
            {
                'employee_code': 'NV001',
                'full_name': 'Nguyễn Văn An',
                'department': 'Kỹ thuật',
                'position': 'Lập trình viên',
                'qr_code_data': 'EMP_NV001_QR',
                'password_hash': generate_password_hash('123456')
            },
            {
                'employee_code': 'NV002',
                'full_name': 'Trần Thị Bình',
                'department': 'Kế toán',
                'position': 'Kế toán viên',
                'qr_code_data': 'EMP_NV002_QR',
                'password_hash': generate_password_hash('123456')
            },
            {
                'employee_code': 'NV003',
                'full_name': 'Lê Văn Cường',
                'department': 'Kỹ thuật',
                'position': 'Tester',
                'qr_code_data': 'EMP_NV003_QR',
                'password_hash': generate_password_hash('123456')
            },
            {
                'employee_code': 'NV004',
                'full_name': 'Phạm Thị Dung',
                'department': 'Nhân sự',
                'position': 'Chuyên viên nhân sự',
                'qr_code_data': 'EMP_NV004_QR',
                'password_hash': generate_password_hash('123456')
            }
        ]
        
        for emp_data in sample_employees:
            if not Employee.query.filter_by(employee_code=emp_data['employee_code']).first():
                employee = Employee(**emp_data)
                db.session.add(employee)
                print(f"Đã tạo nhân viên: {emp_data['employee_code']} - {emp_data['full_name']}")
        
        # Commit tất cả thay đổi
        db.session.commit()
        print("Khởi tạo dữ liệu mẫu thành công!")
        
        print("\n=== Thông tin đăng nhập ===")
        print("HR Admin: admin / admin123")
        print("Nhân viên: NV001, NV002, NV003, NV004 / 123456")
        print("QR Code data cho test: EMP_NV001_QR, EMP_NV002_QR, EMP_NV003_QR, EMP_NV004_QR")

if __name__ == '__main__':
    init_sample_data()

