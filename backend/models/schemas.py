"""Pydantic request and response schemas."""

from datetime import datetime
from typing import Any, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserRegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    role: str = Field(default="citizen", pattern="^(citizen|authority)$")


class UserLoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    role: str
    created_at: datetime


class AuthTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class DetectedObjectSchema(BaseModel):
    label: str
    confidence: float
    bbox: list[float] = Field(default_factory=list)


class AIResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    report_id: int
    detected_objects: list[dict[str, Any]]
    primary_category: str
    confidence: float
    waste_count: int
    model_version: str
    is_simulated: bool
    disclaimer: str
    created_at: datetime


class PollutionReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    location_name: str
    description: str
    latitude: float
    longitude: float
    image_url: Optional[str] = None
    report_date: datetime
    status: str
    severity_score: float
    user_id: Optional[int] = None
    created_at: datetime
    ai_result: Optional[AIResultResponse] = None


class ReportStatusUpdate(BaseModel):
    status: str = Field(..., pattern="^(pending|verified|resolved|dismissed)$")


class HotspotResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    location_name: str
    latitude: float
    longitude: float
    report_count: int
    verified_count: int
    avg_severity: float
    hotspot_score: float
    risk_category: str
    updated_at: datetime


class WaterReadingCreate(BaseModel):
    station_name: str = Field(..., min_length=2, max_length=160)
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    ph: float = Field(..., ge=0.0, le=14.0)
    dissolved_oxygen: float = Field(..., ge=0.0, le=25.0)
    turbidity: float = Field(..., ge=0.0, le=2000.0)
    temperature: Optional[float] = Field(default=24.0, ge=-5.0, le=60.0)
    is_simulated: bool = True
    reading_date: Optional[datetime] = None


class WaterReadingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    station_name: str
    latitude: float
    longitude: float
    ph: float
    dissolved_oxygen: float
    turbidity: float
    temperature: Optional[float] = None
    is_anomaly: bool
    anomaly_score: float
    anomaly_reason: Optional[str] = None
    is_simulated: bool
    reading_date: datetime


class RecommendationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    location_name: str
    category: str
    priority: str
    summary: str
    action_items: list[str]
    generated_by: str
    created_at: datetime


class AssistantQueryRequest(BaseModel):
    question: str = Field(..., min_length=2, max_length=2000)
    location_filter: Optional[str] = None


class AssistantQueryResponse(BaseModel):
    answer: str
    provider: str
    grounded_context: dict[str, Any]
    disclaimer: str


class ActivityLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: Optional[int] = None
    action: str
    entity_type: str
    entity_id: Optional[int] = None
    details: Optional[str] = None
    timestamp: datetime
