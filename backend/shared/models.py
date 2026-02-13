"""SQLAlchemy ORM models for the Crop Supply Chain system."""

import enum
from datetime import datetime
from sqlalchemy import (
    Column, Integer, String, Float, Boolean, DateTime, ForeignKey,
    Text, Enum, JSON, BigInteger
)
from sqlalchemy.orm import relationship
from .database import Base


# ── Enums ──────────────────────────────────────────────────────────────────

class UserRole(str, enum.Enum):
    farmer = "farmer"
    buyer = "buyer"
    admin = "admin"
    transporter = "transporter"
    authority = "authority"


class BatchStatus(str, enum.Enum):
    planted = "planted"
    harvested = "harvested"
    processing = "processing"
    shipping = "shipping"
    delivered = "delivered"


class EventType(str, enum.Enum):
    SPLIT = "SPLIT"
    MERGE = "MERGE"
    TRANSFER = "TRANSFER"
    PROCESS = "PROCESS"
    HARVEST = "HARVEST"
    PLANT = "PLANT"


class DeviceStatus(str, enum.Enum):
    active = "active"
    inactive = "inactive"
    maintenance = "maintenance"


# ── Users & Roles ──────────────────────────────────────────────────────────

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(100), unique=True, nullable=False, index=True)
    email = Column(String(255), unique=True, nullable=True)
    full_name = Column(String(255), nullable=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(Enum(UserRole), nullable=False, default=UserRole.farmer)
    public_key = Column(Text, nullable=True)  # For device signature verification
    disabled = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    farms = relationship("Farm", back_populates="owner")
    batches = relationship("Batch", back_populates="farmer")


class Farm(Base):
    __tablename__ = "farms"

    id = Column(Integer, primary_key=True, index=True)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String(255), nullable=False)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    size_hectares = Column(Float, nullable=True)
    certification_status = Column(String(100), default="pending")
    created_at = Column(DateTime, default=datetime.utcnow)

    owner = relationship("User", back_populates="farms")


# ── Supply Chain Core ──────────────────────────────────────────────────────

class Batch(Base):
    __tablename__ = "batches"

    id = Column(Integer, primary_key=True, index=True)
    farmer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    crop_type = Column(String(100), nullable=False)
    planting_date = Column(DateTime, nullable=True)
    harvest_date = Column(DateTime, nullable=True)
    status = Column(Enum(BatchStatus), default=BatchStatus.planted)
    quantity = Column(Float, nullable=False)
    unit = Column(String(20), default="kg")
    location = Column(String(255), nullable=True)
    parent_batch_id = Column(Integer, ForeignKey("batches.id"), nullable=True)
    blockchain_tx_hash = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    farmer = relationship("User", back_populates="batches")
    events = relationship("BatchEvent", back_populates="batch")
    sensor_readings = relationship("SensorReading", back_populates="batch")
    quality_scores = relationship("QualityScore", back_populates="batch")
    price_predictions = relationship("PricePrediction", back_populates="batch")
    logistics = relationship("Logistics", back_populates="batch")


class BatchEvent(Base):
    __tablename__ = "batch_events"

    id = Column(Integer, primary_key=True, index=True)
    batch_id = Column(Integer, ForeignKey("batches.id"), nullable=False)
    event_type = Column(Enum(EventType), nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow)
    actor_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    data = Column(JSON, nullable=True)
    tx_hash = Column(String(255), nullable=True)

    batch = relationship("Batch", back_populates="events")


class Logistics(Base):
    __tablename__ = "logistics"

    id = Column(Integer, primary_key=True, index=True)
    batch_id = Column(Integer, ForeignKey("batches.id"), nullable=False)
    transporter_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    pickup_time = Column(DateTime, nullable=True)
    delivery_time = Column(DateTime, nullable=True)
    start_location = Column(String(255), nullable=True)
    end_location = Column(String(255), nullable=True)
    status = Column(String(50), default="pending")

    batch = relationship("Batch", back_populates="logistics")


# ── IoT & Quality ──────────────────────────────────────────────────────────

class Device(Base):
    __tablename__ = "devices"

    id = Column(Integer, primary_key=True, index=True)
    device_uid = Column(String(100), unique=True, nullable=False, index=True)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    device_type = Column(String(50), nullable=True)
    public_key = Column(Text, nullable=True)
    status = Column(Enum(DeviceStatus), default=DeviceStatus.active)
    last_heartbeat = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    sensors = relationship("Sensor", back_populates="device")


class Sensor(Base):
    __tablename__ = "sensors"

    id = Column(Integer, primary_key=True, index=True)
    device_id = Column(Integer, ForeignKey("devices.id"), nullable=False)
    sensor_type = Column(String(50), nullable=False)  # temp, humidity, soil, gps
    unit = Column(String(20), nullable=True)

    device = relationship("Device", back_populates="sensors")
    readings = relationship("SensorReading", back_populates="sensor")


class SensorReading(Base):
    __tablename__ = "sensor_readings"

    id = Column(Integer, primary_key=True, index=True)
    sensor_id = Column(Integer, ForeignKey("sensors.id"), nullable=True)
    batch_id = Column(Integer, ForeignKey("batches.id"), nullable=True)
    device_uid = Column(String(100), nullable=True, index=True)
    timestamp = Column(BigInteger, nullable=False)
    temperature = Column(Float, nullable=True)
    humidity = Column(Float, nullable=True)
    soil_moisture = Column(Float, nullable=True)
    gps_lat = Column(Float, nullable=True)
    gps_lon = Column(Float, nullable=True)
    raw_signature = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    sensor = relationship("Sensor", back_populates="readings")
    batch = relationship("Batch", back_populates="sensor_readings")


# ── Analysis & AI ──────────────────────────────────────────────────────────

class QualityScore(Base):
    __tablename__ = "quality_scores"

    id = Column(Integer, primary_key=True, index=True)
    batch_id = Column(Integer, ForeignKey("batches.id"), nullable=False)
    score = Column(Float, nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow)
    model_version = Column(String(50), nullable=True)
    inputs_hash = Column(String(255), nullable=True)

    batch = relationship("Batch", back_populates="quality_scores")


class PricePrediction(Base):
    __tablename__ = "price_predictions"

    id = Column(Integer, primary_key=True, index=True)
    batch_id = Column(Integer, ForeignKey("batches.id"), nullable=True)
    predicted_price = Column(Float, nullable=False)
    confidence = Column(Float, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    model_version = Column(String(50), nullable=True)

    batch = relationship("Batch", back_populates="price_predictions")
