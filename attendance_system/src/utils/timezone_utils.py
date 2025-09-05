"""
Utility functions for handling timezone in Vietnam
"""
from datetime import datetime, timezone, timedelta

# Vietnam timezone UTC+7
VIETNAM_TZ = timezone(timedelta(hours=7))

def vietnam_now():
    """Get current datetime in Vietnam timezone"""
    return datetime.now(VIETNAM_TZ)

def vietnam_now_naive():
    """Get current datetime in Vietnam timezone as naive datetime (without timezone info)"""
    return vietnam_now().replace(tzinfo=None)

def convert_utc_to_vietnam(utc_datetime):
    """Convert UTC datetime to Vietnam timezone"""
    if utc_datetime.tzinfo is None:
        # Assume it's UTC if no timezone info
        utc_datetime = utc_datetime.replace(tzinfo=timezone.utc)
    return utc_datetime.astimezone(VIETNAM_TZ)

def format_vietnam_time(dt, format_str='%Y-%m-%d %H:%M:%S'):
    """Format datetime in Vietnam timezone"""
    if dt.tzinfo is None:
        # Assume it's already Vietnam time if naive
        vietnam_time = dt
    else:
        vietnam_time = convert_utc_to_vietnam(dt)
    return vietnam_time.strftime(format_str)
