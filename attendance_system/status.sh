#!/bin/bash

echo "🔍 Attendance System Status Check"
echo "=================================="

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

check_service() {
    if systemctl is-active --quiet $1; then
        echo -e "${GREEN}✅ $1 is running${NC}"
    else
        echo -e "${RED}❌ $1 is not running${NC}"
    fi
}

check_port() {
    if netstat -tuln | grep -q ":$1 "; then
        echo -e "${GREEN}✅ Port $1 is listening${NC}"
    else
        echo -e "${RED}❌ Port $1 is not listening${NC}"
    fi
}

check_website() {
    if curl -s -o /dev/null -w "%{http_code}" $1 | grep -q "200"; then
        echo -e "${GREEN}✅ Website $1 is responding${NC}"
    else
        echo -e "${RED}❌ Website $1 is not responding${NC}"
    fi
}

echo -e "${YELLOW}📋 Service Status:${NC}"
check_service "attendance"
check_service "nginx"

echo -e "\n${YELLOW}🌐 Port Status:${NC}"
check_port "80"
check_port "443" 
check_port "5001"

echo -e "\n${YELLOW}🔗 Website Status:${NC}"
check_website "http://chamcong.passportlounge.net"
check_website "http://localhost"

echo -e "\n${YELLOW}💾 Database Status:${NC}"
if [ -f "/var/www/attendance_system/src/database/app.db" ]; then
    DB_SIZE=$(du -h /var/www/attendance_system/src/database/app.db | cut -f1)
    echo -e "${GREEN}✅ Database exists (Size: $DB_SIZE)${NC}"
else
    echo -e "${RED}❌ Database not found${NC}"
fi

echo -e "\n${YELLOW}📊 System Resources:${NC}"
echo "CPU Usage: $(top -bn1 | grep "Cpu(s)" | awk '{print $2}' | cut -d'%' -f1)%"
echo "Memory Usage: $(free | grep Mem | awk '{printf("%.1f%%", $3/$2 * 100.0)}')"
echo "Disk Usage: $(df -h / | awk 'NR==2{printf "%s", $5}')"

echo -e "\n${YELLOW}📝 Recent Logs:${NC}"
echo "Last 5 lines from attendance service:"
journalctl -u attendance -n 5 --no-pager

echo -e "\n${YELLOW}🔧 Quick Commands:${NC}"
echo "• View logs: journalctl -u attendance -f"
echo "• Restart service: systemctl restart attendance"
echo "• Update app: ./update.sh"
echo "• Backup: ./backup.sh"
