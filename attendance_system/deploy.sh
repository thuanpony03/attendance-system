#!/bin/bash

echo "🚀 Deployment Script for Attendance System"
echo "Domain: http://chamcong.passportlounge.net/"
echo "================================================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Check if running as root
if [ "$EUID" -ne 0 ]; then
    print_error "Please run as root (use sudo)"
    exit 1
fi

print_status "Starting deployment..."

# Update system
print_status "Updating system packages..."
apt update && apt upgrade -y

# Install required packages
print_status "Installing required packages..."
apt install -y python3 python3-pip python3-venv nginx supervisor

# Create application directory
print_status "Setting up application directory..."
mkdir -p /var/www/attendance_system
cp -r . /var/www/attendance_system/

# Set permissions
chown -R www-data:www-data /var/www/attendance_system
chmod -R 755 /var/www/attendance_system

# Create virtual environment
print_status "Setting up Python virtual environment..."
cd /var/www/attendance_system
sudo -u www-data python3 -m venv venv
sudo -u www-data /var/www/attendance_system/venv/bin/pip install --upgrade pip
sudo -u www-data /var/www/attendance_system/venv/bin/pip install -r requirements.txt
sudo -u www-data /var/www/attendance_system/venv/bin/pip install gunicorn

# Install service
print_status "Installing systemd service..."
cp attendance.service /etc/systemd/system/
systemctl daemon-reload
systemctl enable attendance
systemctl start attendance

# Configure Nginx
print_status "Configuring Nginx..."
cp nginx.conf /etc/nginx/sites-available/attendance
ln -sf /etc/nginx/sites-available/attendance /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl restart nginx

# Initialize database
print_status "Initializing database..."
cd /var/www/attendance_system
sudo -u www-data /var/www/attendance_system/venv/bin/python -c "
from src.main import app, db
from src.init_data import init_database
with app.app_context():
    init_database()
print('Database initialized successfully!')
"

# Check services status
print_status "Checking services status..."
systemctl status attendance --no-pager
systemctl status nginx --no-pager

print_status "🎉 Deployment completed!"
echo ""
echo "================================================"
echo "🌐 Your application is now available at:"
echo "   http://chamcong.passportlounge.net/"
echo ""
echo "📋 Default credentials:"
echo "   HR Admin: admin / admin123"
echo "   Employee: nv001 / password123"
echo ""
echo "📁 Application files: /var/www/attendance_system"
echo "📊 Service logs: journalctl -u attendance -f"
echo "🌍 Nginx logs: /var/log/nginx/"
echo "================================================"
