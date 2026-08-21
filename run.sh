#!/usr/bin/env bash
set -e

# Install dependencies (cached on Replit)
python -m pip install --upgrade pip
pip install --no-cache-dir -r requirements.txt

# Use PORT if provided by Replit otherwise default to 3000
PORT=${PORT:-3000}

# Start the app
exec uvicorn app.main:app --host 0.0.0.0 --port $PORT
