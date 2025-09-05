#!/bin/bash

echo "🔄 Quick Update Script for Attendance System"
echo "=============================================="

# Colors
GREEN='\033[0;32m'
NC='\033[0m'

print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

# Check if running as root
if [ "$EUID" -ne 0 ]; then
    echo "❌ Please run as root (use sudo)"
    exit 1
fi

print_status "Stopping application..."
systemctl stop attendance

print_status "Backing up current version..."
cp -r /var/www/attendance_system /var/www/attendance_system_backup_$(date +%Y%m%d_%H%M%S)

print_status "Copying new files..."
cp -r . /var/www/attendance_system/
chown -R www-data:www-data /var/www/attendance_system

print_status "Installing/updating dependencies..."
cd /var/www/attendance_system
sudo -u www-data /var/www/attendance_system/venv/bin/pip install -r requirements.txt

print_status "Starting application..."
systemctl start attendance
systemctl restart nginx

print_status "🎉 Update completed!"
echo "Check status: systemctl status attendance"
