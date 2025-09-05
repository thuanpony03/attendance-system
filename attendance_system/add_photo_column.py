#!/usr/bin/env python3
"""
Script để thêm cột photo_filename vào bảng attendances
"""

import sqlite3
import os

def add_photo_column():
    # Đường dẫn đến database
    db_path = os.path.join(os.path.dirname(__file__), 'src', 'database', 'app.db')
    
    if not os.path.exists(db_path):
        print(f"Database không tồn tại tại: {db_path}")
        return
    
    try:
        # Kết nối database
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        
        # Kiểm tra xem cột đã tồn tại chưa
        cursor.execute("PRAGMA table_info(attendances)")
        columns = [column[1] for column in cursor.fetchall()]
        
        if 'photo_filename' in columns:
            print("Cột photo_filename đã tồn tại!")
            return
        
        # Thêm cột mới
        cursor.execute("ALTER TABLE attendances ADD COLUMN photo_filename VARCHAR(255)")
        conn.commit()
        
        print("Đã thêm cột photo_filename vào bảng attendances thành công!")
        
        # Tạo thư mục uploads nếu chưa có
        uploads_dir = os.path.join(os.path.dirname(__file__), 'uploads', 'attendance_photos')
        os.makedirs(uploads_dir, exist_ok=True)
        print(f"Đã tạo thư mục uploads tại: {uploads_dir}")
        
    except sqlite3.Error as e:
        print(f"Lỗi database: {e}")
    except Exception as e:
        print(f"Lỗi: {e}")
    finally:
        if conn:
            conn.close()

if __name__ == "__main__":
    add_photo_column()
