FROM python:3.9-slim

WORKDIR /app

RUN apt-get update && apt-get install -y gcc libpq-dev && rm -rf /var/lib/apt/lists/*

# Copy shared module first
COPY shared/ /app/shared/

# Copy service
COPY blockchain-service/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY blockchain-service/ .

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8004"]
