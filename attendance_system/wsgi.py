#!/usr/bin/env python3
"""
WSGI Entry Point for Production Deployment
"""
import os
import sys

# Add the application directory to Python path
sys.path.insert(0, os.path.dirname(__file__))

from src.main import app

# Configure for production
app.config['DEBUG'] = False
app.config['ENV'] = 'production'

if __name__ == "__main__":
    app.run()
