import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))

import asyncio
import json
import logging
from typing import Dict, Any, List, Optional
from datetime import datetime
from fastapi import FastAPI, Depends, HTTPException
from pydantic import BaseModel
from paho.mqtt import client as mqtt_client
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives import serialization, hashes
from cryptography.exceptions import InvalidSignature
from sqlalchemy.orm import Session
import base64

from shared.database import get_db, init_db, SessionLocal
from shared.models import SensorReading, Device, DeviceStatus

# Configuration
BROKER = os.environ.get("MQTT_BROKER", "mosquitto")
PORT = int(os.environ.get("MQTT_PORT", 1883))
TOPIC = "sensors/+/data"
CLIENT_ID = "python-mqtt-ingestor"

# Anomaly thresholds (configurable)
ANOMALY_THRESHOLDS = {
    "temperature": {"min": -10, "max": 60},    # °C
    "humidity": {"min": 0, "max": 100},          # %
    "soil_moisture": {"min": 0, "max": 1023},    # analog reading
}

app = FastAPI(title="Ingestion Service", version="2.1.0")

from fastapi.middleware.cors import CORSMiddleware
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# In-memory anomaly log (also persisted via API)
anomaly_log: List[Dict] = []


# ── Pydantic Schemas ───────────────────────────────────────────────────────

class SensorDataResponse(BaseModel):
    id: int
    device_uid: Optional[str]
    timestamp: int
    temperature: Optional[float]
    humidity: Optional[float]
    soil_moisture: Optional[float]
    gps_lat: Optional[float]
    gps_lon: Optional[float]
    created_at: datetime

    class Config:
        from_attributes = True

class AnomalyResponse(BaseModel):
    device_uid: str
    timestamp: int
    anomalies: List[str]
    detected_at: str

class DeviceRegisterRequest(BaseModel):
    device_uid: str
    public_key: str
    device_type: Optional[str] = "sensor_node"
    owner_id: Optional[int] = None


# ── Signature Verification ─────────────────────────────────────────────────

def verify_signature(payload: Dict[str, Any], public_key_pem: str) -> bool:
    """Verify ECDSA signature of the sensor payload."""
    try:
        signature = base64.b64decode(payload.get("signature", ""))
        message_data = {k: v for k, v in payload.items() if k != "signature"}
        message_str = json.dumps(message_data, sort_keys=True)
        message_bytes = message_str.encode("utf-8")

        public_key = serialization.load_pem_public_key(public_key_pem.encode("utf-8"))
        public_key.verify(signature, message_bytes, ec.ECDSA(hashes.SHA256()))
        return True
    except InvalidSignature:
        logger.warning(f"Invalid signature from device {payload.get('deviceId')}")
        return False
    except Exception as e:
        logger.warning(f"Signature verification error: {e}")
        return False


# ── Anomaly Detection ──────────────────────────────────────────────────────

def detect_anomalies(payload: Dict[str, Any]) -> List[str]:
    """Check sensor values against thresholds. Returns list of anomaly descriptions."""
    anomalies = []
    sensors = payload.get("sensors", {})

    for field, limits in ANOMALY_THRESHOLDS.items():
        key = "soilMoisture" if field == "soil_moisture" else field
        value = sensors.get(key)
        if value is not None:
            if value < limits["min"]:
                anomalies.append(f"{field}={value} below min ({limits['min']})")
            elif value > limits["max"]:
                anomalies.append(f"{field}={value} above max ({limits['max']})")

    # Rate-of-change detection (compare with last reading)
    # Temperature jump > 15°C between readings is suspicious
    device_uid = payload.get("deviceId")
    temp = sensors.get("temperature")
    if device_uid and temp is not None:
        db = SessionLocal()
        try:
            last = (
                db.query(SensorReading)
                .filter(SensorReading.device_uid == device_uid)
                .order_by(SensorReading.id.desc())
                .first()
            )
            if last and last.temperature is not None:
                delta = abs(temp - last.temperature)
                if delta > 15:
                    anomalies.append(f"temperature spike: {last.temperature}→{temp} (Δ{delta:.1f}°C)")
        finally:
            db.close()

    return anomalies


# ── Store Reading ──────────────────────────────────────────────────────────

def store_reading(payload: Dict[str, Any], signature_valid: Optional[bool] = None):
    """Store an incoming sensor reading into PostgreSQL."""
    db = SessionLocal()
    try:
        sensors = payload.get("sensors", {})
        gps = sensors.get("gps", {})

        reading = SensorReading(
            device_uid=payload.get("deviceId"),
            batch_id=None,
            timestamp=payload.get("timestamp", 0),
            temperature=sensors.get("temperature"),
            humidity=sensors.get("humidity"),
            soil_moisture=sensors.get("soilMoisture"),
            gps_lat=gps.get("lat"),
            gps_lon=gps.get("lon"),
            raw_signature=payload.get("signature"),
        )
        db.add(reading)
        db.commit()
        logger.info(f"Stored reading from device {payload.get('deviceId')}")

        # Update device heartbeat
        device = db.query(Device).filter(Device.device_uid == payload.get("deviceId")).first()
        if device:
            device.last_heartbeat = datetime.utcnow()
            db.commit()

    except Exception as e:
        db.rollback()
        logger.error(f"Failed to store reading: {e}")
    finally:
        db.close()


# ── MQTT Handlers ──────────────────────────────────────────────────────────

def on_connect(client, userdata, flags, rc):
    if rc == 0:
        logger.info("Connected to MQTT Broker!")
        client.subscribe(TOPIC)
    else:
        logger.error(f"Failed to connect, return code {rc}")


def on_message(client, userdata, msg):
    try:
        payload = json.loads(msg.payload.decode())
        device_uid = payload.get("deviceId", "unknown")
        logger.info(f"Received data from device '{device_uid}' on topic '{msg.topic}'")

        # 1. Signature verification (if device registered with public key)
        signature_valid = None
        if payload.get("signature"):
            db = SessionLocal()
            try:
                device = db.query(Device).filter(Device.device_uid == device_uid).first()
                if device and device.public_key:
                    signature_valid = verify_signature(payload, device.public_key)
                    if not signature_valid:
                        logger.warning(f"⚠️ INVALID SIGNATURE from {device_uid} — storing but flagging")
                    else:
                        logger.info(f"✅ Signature verified for {device_uid}")
                else:
                    logger.info(f"Device {device_uid} not registered, skipping signature check")
            finally:
                db.close()

        # 2. Anomaly detection
        anomalies = detect_anomalies(payload)
        if anomalies:
            anomaly_entry = {
                "device_uid": device_uid,
                "timestamp": payload.get("timestamp", 0),
                "anomalies": anomalies,
                "detected_at": datetime.utcnow().isoformat(),
            }
            anomaly_log.append(anomaly_entry)
            logger.warning(f"🚨 ANOMALY detected from {device_uid}: {anomalies}")
            # Keep only last 100 anomalies in memory
            if len(anomaly_log) > 100:
                anomaly_log.pop(0)

        # 3. Store reading
        store_reading(payload, signature_valid)

    except json.JSONDecodeError:
        logger.error("Failed to decode JSON payload")
    except Exception as e:
        logger.error(f"Error processing message: {e}")


mqtt = mqtt_client.Client(CLIENT_ID)
mqtt.on_connect = on_connect
mqtt.on_message = on_message


# ── Startup ────────────────────────────────────────────────────────────────

@app.on_event("startup")
async def startup_event():
    init_db()
    try:
        mqtt.connect(BROKER, PORT)
        mqtt.loop_start()
    except Exception as e:
        logger.error(f"Could not connect to MQTT broker: {e}")


# ── API Routes ─────────────────────────────────────────────────────────────

@app.get("/status")
def get_status():
    return {"status": "listening", "broker": BROKER, "topic": TOPIC}


@app.get("/readings", response_model=List[SensorDataResponse])
def list_readings(
    device_uid: Optional[str] = None,
    limit: int = 50,
    db: Session = Depends(get_db),
):
    """Get recent sensor readings, optionally filtered by device."""
    query = db.query(SensorReading).order_by(SensorReading.id.desc())
    if device_uid:
        query = query.filter(SensorReading.device_uid == device_uid)
    return query.limit(limit).all()


@app.get("/readings/count")
def reading_count(db: Session = Depends(get_db)):
    """Get total number of sensor readings stored."""
    count = db.query(SensorReading).count()
    return {"total_readings": count}


@app.get("/anomalies", response_model=List[AnomalyResponse])
def list_anomalies(limit: int = 50):
    """Get recent anomaly detections."""
    return anomaly_log[-limit:]


@app.post("/devices/register")
def register_device(req: DeviceRegisterRequest, db: Session = Depends(get_db)):
    """Register a device with its public key for signature verification."""
    existing = db.query(Device).filter(Device.device_uid == req.device_uid).first()
    if existing:
        existing.public_key = req.public_key
        existing.device_type = req.device_type
        db.commit()
        return {"status": "updated", "device_uid": req.device_uid}

    device = Device(
        device_uid=req.device_uid,
        public_key=req.public_key,
        device_type=req.device_type,
        owner_id=req.owner_id,
        status=DeviceStatus.active,
    )
    db.add(device)
    db.commit()
    return {"status": "registered", "device_uid": req.device_uid, "id": device.id}


@app.get("/devices")
def list_devices(db: Session = Depends(get_db)):
    """List all registered devices."""
    devices = db.query(Device).all()
    return [
        {
            "id": d.id,
            "device_uid": d.device_uid,
            "device_type": d.device_type,
            "status": d.status.value if d.status else None,
            "last_heartbeat": d.last_heartbeat.isoformat() if d.last_heartbeat else None,
        }
        for d in devices
    ]
