"""Database ORM models for Project Narmada - RiverSentry AI."""

from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from backend.database.connection import Base


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(32), default="citizen", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    reports = relationship("PollutionReport", back_populates="reporter")
    water_readings = relationship("WaterReading", back_populates="recorder")
    activity_logs = relationship("ActivityLog", back_populates="user")


class PollutionReport(Base):
    __tablename__ = "pollution_reports"

    id = Column(Integer, primary_key=True, index=True)
    location_name = Column(String(160), index=True, nullable=False)
    description = Column(Text, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    image_url = Column(String(500), nullable=True)
    report_date = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    status = Column(String(32), default="pending", nullable=False)
    severity_score = Column(Float, default=0.0, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    reporter = relationship("User", back_populates="reports")
    ai_result = relationship(
        "AIResult",
        back_populates="report",
        uselist=False,
        cascade="all, delete-orphan",
    )


class AIResult(Base):
    __tablename__ = "ai_results"

    id = Column(Integer, primary_key=True, index=True)
    report_id = Column(Integer, ForeignKey("pollution_reports.id"), unique=True, nullable=False)
    detected_objects = Column(JSON, default=list, nullable=False)
    primary_category = Column(String(100), nullable=False)
    confidence = Column(Float, nullable=False)
    waste_count = Column(Integer, default=0, nullable=False)
    model_version = Column(String(100), nullable=False)
    is_simulated = Column(Boolean, default=False, nullable=False)
    disclaimer = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    report = relationship("PollutionReport", back_populates="ai_result")


class WaterReading(Base):
    __tablename__ = "water_readings"

    id = Column(Integer, primary_key=True, index=True)
    station_name = Column(String(160), index=True, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    ph = Column(Float, nullable=False)
    dissolved_oxygen = Column(Float, nullable=False)
    turbidity = Column(Float, nullable=False)
    temperature = Column(Float, nullable=True)
    is_anomaly = Column(Boolean, default=False, nullable=False)
    anomaly_score = Column(Float, default=0.0, nullable=False)
    anomaly_reason = Column(Text, nullable=True)
    is_simulated = Column(Boolean, default=True, nullable=False)
    reading_date = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    recorded_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)

    recorder = relationship("User", back_populates="water_readings")


class Hotspot(Base):
    __tablename__ = "hotspots"

    id = Column(Integer, primary_key=True, index=True)
    location_name = Column(String(160), unique=True, index=True, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    report_count = Column(Integer, default=0, nullable=False)
    verified_count = Column(Integer, default=0, nullable=False)
    avg_severity = Column(Float, default=0.0, nullable=False)
    hotspot_score = Column(Float, default=0.0, nullable=False)
    risk_category = Column(String(32), default="low", nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)


class Recommendation(Base):
    __tablename__ = "recommendations"

    id = Column(Integer, primary_key=True, index=True)
    location_name = Column(String(160), index=True, nullable=False)
    category = Column(String(80), nullable=False)
    priority = Column(String(32), default="medium", nullable=False)
    summary = Column(Text, nullable=False)
    action_items = Column(JSON, default=list, nullable=False)
    generated_by = Column(String(80), default="riversentry-rule-engine", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)


class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    action = Column(String(100), nullable=False)
    entity_type = Column(String(80), nullable=False)
    entity_id = Column(Integer, nullable=True)
    details = Column(Text, nullable=True)
    timestamp = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    user = relationship("User", back_populates="activity_logs")
