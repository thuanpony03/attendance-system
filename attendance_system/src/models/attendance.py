from flask_sqlalchemy import SQLAlchemy
from src.models.user import db
from datetime import datetime
from src.utils.timezone_utils import vietnam_now_naive

class Attendance(db.Model):
    __tablename__ = 'attendances'
    
    id = db.Column(db.Integer, primary_key=True)
    employee_id = db.Column(db.Integer, db.ForeignKey('employees.id'), nullable=False)
    timestamp = db.Column(db.DateTime, nullable=False, default=vietnam_now_naive)
    type = db.Column(db.String(20), nullable=False)  # 'check-in' hoặc 'check-out'
    latitude = db.Column(db.Float, nullable=False)
    longitude = db.Column(db.Float, nullable=False)
    qr_data = db.Column(db.String(100))  # Dữ liệu từ mã QR được quét
    photo_filename = db.Column(db.String(255))  # Tên file ảnh xác nhận

    def __repr__(self):
        return f'<Attendance {self.employee_id}: {self.type} at {self.timestamp}>'

    def to_dict(self):
        from src.utils.timezone_utils import format_vietnam_time
        return {
            'id': self.id,
            'employee_id': self.employee_id,
            'timestamp': format_vietnam_time(self.timestamp, '%Y-%m-%d %H:%M:%S') if self.timestamp else None,
            'type': self.type,
            'latitude': self.latitude,
            'longitude': self.longitude,
            'qr_data': self.qr_data,
            'photo_filename': self.photo_filename
        }

