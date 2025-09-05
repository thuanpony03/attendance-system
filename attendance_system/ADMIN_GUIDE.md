# 🎯 Hướng dẫn quản lý hệ thống chấm công

## 📋 Scripts quản lý có sẵn

### 1. `deploy.sh` - Triển khai hệ thống lần đầu
```bash
sudo ./deploy.sh
```
- Cài đặt toàn bộ hệ thống từ đầu
- Tạo cơ sở dữ liệu và dữ liệu mẫu
- Cấu hình nginx và systemd

### 2. `update.sh` - Cập nhật hệ thống nhanh
```bash
sudo ./update.sh
```
- Dừng dịch vụ, sao lưu phiên bản cũ
- Copy code mới và khởi động lại
- Không ảnh hưởng cơ sở dữ liệu

### 3. `backup.sh` - Sao lưu dữ liệu
```bash
sudo ./backup.sh
```
- Sao lưu database và code
- Tự động xóa backup cũ (>7 ngày)
- Lưu tại `/var/backups/attendance_system/`

### 4. `status.sh` - Kiểm tra trạng thái hệ thống
```bash
./status.sh
```
- Kiểm tra dịch vụ, port, website
- Hiển thị tài nguyên hệ thống
- Xem log gần đây

## 🔧 Lệnh quản lý thường dùng

### Quản lý dịch vụ
```bash
# Khởi động
sudo systemctl start attendance

# Dừng
sudo systemctl stop attendance

# Khởi động lại
sudo systemctl restart attendance

# Xem trạng thái
sudo systemctl status attendance

# Xem log
sudo journalctl -u attendance -f
```

### Quản lý nginx
```bash
# Khởi động lại nginx
sudo systemctl restart nginx

# Kiểm tra cấu hình
sudo nginx -t

# Reload cấu hình
sudo systemctl reload nginx
```

## 🗂️ Cấu trúc thư mục quan trọng

```
/var/www/attendance_system/     # Code ứng dụng
├── src/database/app.db         # Cơ sở dữ liệu SQLite
├── venv/                       # Python virtual environment
└── static/                     # Files frontend build

/var/backups/attendance_system/ # Thư mục backup
/var/log/                      # Log files
/etc/nginx/sites-available/    # Cấu hình nginx
/etc/systemd/system/           # Service files
```

## 📅 Backup tự động

Thêm vào crontab của root:
```bash
sudo crontab -e
```

Copy nội dung từ file `crontab_config`:
- Backup hàng ngày lúc 2h sáng
- Status check hàng tuần
- Dọn log hàng tháng

## 🚨 Xử lý sự cố

### Website không truy cập được
1. Kiểm tra dịch vụ: `./status.sh`
2. Xem log: `sudo journalctl -u attendance -n 50`
3. Khởi động lại: `sudo systemctl restart attendance nginx`

### Database bị lỗi
1. Restore từ backup:
```bash
sudo systemctl stop attendance
cp /var/backups/attendance_system/app_db_YYYYMMDD_HHMMSS.db /var/www/attendance_system/src/database/app.db
sudo systemctl start attendance
```

### Cập nhật code
1. Copy code mới vào thư mục hiện tại
2. Chạy: `sudo ./update.sh`

### Khôi phục toàn bộ hệ thống
1. Giải nén backup:
```bash
cd /var/www
sudo tar -xzf /var/backups/attendance_system/app_files_YYYYMMDD_HHMMSS.tar.gz
sudo chown -R www-data:www-data attendance_system
sudo systemctl restart attendance
```

## 🔐 Bảo mật

- Files quan trọng thuộc sở hữu www-data
- Database không truy cập trực tiếp từ internet
- Nginx proxy che giấu Flask server
- Backup được bảo vệ quyền root

## 📞 Liên hệ hỗ trợ

- URL: http://chamcong.passportlounge.net
- Server path: /var/www/attendance_system
- Service name: attendance
- Port internal: 5001
- Port external: 80, 443
