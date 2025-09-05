#!/bin/bash

echo "📦 Database Backup Script"
echo "========================"

# Configuration
BACKUP_DIR="/var/backups/attendance_system"
APP_DIR="/var/www/attendance_system"
DAYS_TO_KEEP=7

# Colors
GREEN='\033[0;32m'
NC='\033[0m'

print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

# Create backup directory
mkdir -p $BACKUP_DIR

# Generate timestamp
TIMESTAMP=$(date +%Y%m%d_%H%M%S)

print_status "Creating database backup..."
cp $APP_DIR/src/database/app.db $BACKUP_DIR/app_db_$TIMESTAMP.db

print_status "Creating application backup..."
tar -czf $BACKUP_DIR/app_files_$TIMESTAMP.tar.gz -C /var/www attendance_system

print_status "Cleaning old backups (older than $DAYS_TO_KEEP days)..."
find $BACKUP_DIR -name "*.db" -mtime +$DAYS_TO_KEEP -delete
find $BACKUP_DIR -name "*.tar.gz" -mtime +$DAYS_TO_KEEP -delete

print_status "📦 Backup completed!"
echo "Backup location: $BACKUP_DIR"
echo "Files created:"
ls -la $BACKUP_DIR/*$TIMESTAMP*
