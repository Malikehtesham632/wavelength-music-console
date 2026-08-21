FROM python:3.11-slim

WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1

# Install build dependencies and pip packages
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY . .

# Default port — Fly and other platforms provide PORT at runtime
ENV PORT=8080

# Use shell form so environment variable expansion works
CMD uvicorn app.main:app --host 0.0.0.0 --port $PORT
