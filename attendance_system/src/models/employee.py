from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash
from src.models.user import db

class Employee(db.Model):
    __tablename__ = 'employees'
    
    id = db.Column(db.Integer, primary_key=True)
    employee_code = db.Column(db.String(20), unique=True, nullable=False)
    full_name = db.Column(db.String(100), nullable=False)
    department = db.Column(db.String(50))
    position = db.Column(db.String(50))
    qr_code_data = db.Column(db.String(100), unique=True, nullable=False)
    password_hash = db.Column(db.String(255))  # Để đăng nhập
    
    # Relationships
    attendances = db.relationship('Attendance', backref='employee', lazy=True)
    leave_requests = db.relationship('LeaveRequest', backref='employee', lazy=True)

    def __repr__(self):
        return f'<Employee {self.employee_code}: {self.full_name}>'

    def to_dict(self):
        return {
            'id': self.id,
            'employee_code': self.employee_code,
            'full_name': self.full_name,
            'department': self.department,
            'position': self.position,
            'qr_code_data': self.qr_code_data
        }

    def set_password(self, password):
        """Set password hash"""
        self.password_hash = generate_password_hash(password)
    
    def check_password(self, password):
        """Check password against hash"""
        return check_password_hash(self.password_hash, password)

