from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field, field_validator


class RegisterRequest(BaseModel):
    username: str = Field(min_length=3, max_length=50)
    password: str = Field(min_length=6, max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str


class EnvironmentResponse(BaseModel):
    latitude: float
    longitude: float
    weather: dict
    marine: dict


class SimulationRequest(BaseModel):
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    hours: int = Field(default=12, ge=1, le=72)
    particles: int = Field(default=250, ge=10, le=2000)
    wind_speed_kmh: float = Field(default=15, ge=0, le=150)
    wind_direction_deg: float = Field(default=90, ge=0, le=360)
    current_speed_kmh: float = Field(default=1, ge=0, le=20)
    current_direction_deg: float = Field(default=90, ge=0, le=360)
    spread_km: float = Field(default=1.0, gt=0, le=20)


class SimulationResponse(BaseModel):
    model: str
    hours: int
    particles: int
    geojson: dict


class PredictionRequest(BaseModel):
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    spill_volume_tons: float = Field(gt=0, le=100000)
    wind_speed_kmh: float = Field(ge=0, le=150)
    current_speed_kmh: float = Field(ge=0, le=20)
    distance_to_coast_km: float = Field(ge=0, le=1000)


class PredictionResponse(BaseModel):
    model: str
    severity: str
    risk_score: float
    factors: dict
    geojson: dict


def _validate_coordinate_precision(v: Any, name: str, min_val: float, max_val: float) -> float:
    if v is None:
        raise ValueError(f"{name} is required.")
    s = str(v).strip()
    if "." in s:
        decimals = s.split(".")[1]
        if len(decimals) > 10:
            raise ValueError(f"{name} cannot exceed 10 decimal places.")
    try:
        val = float(v)
    except (ValueError, TypeError):
        raise ValueError(f"{name} must be a valid numeric coordinate.")
    if val < min_val or val > max_val:
        raise ValueError(f"{name} must be between {min_val} and {max_val}.")
    return val


class BacktrackRequest(BaseModel):
    """Observed slick metadata used to begin the Stage 2 investigation."""

    time: datetime
    latitude: float = Field(ge=0, le=90)
    longitude: float = Field(ge=0, le=180)
    latitude_direction: Literal["N", "S"]
    longitude_direction: Literal["E", "W"]
    duration_hours: int = Field(default=24, ge=1, le=72)
    steps: int = Field(default=24, ge=4, le=72)

    @field_validator("latitude", mode="before")
    @classmethod
    def validate_latitude(cls, v: Any) -> float:
        return _validate_coordinate_precision(v, "Latitude", 0.0, 90.0)

    @field_validator("longitude", mode="before")
    @classmethod
    def validate_longitude(cls, v: Any) -> float:
        return _validate_coordinate_precision(v, "Longitude", 0.0, 180.0)


class AttributionRequest(BaseModel):
    """Stage 2 hand-off. Coordinates are signed decimal degrees."""

    source_latitude: float = Field(ge=-90, le=90)
    source_longitude: float = Field(ge=-180, le=180)
    source_time: datetime
    source_area: dict[str, Any] | None = None
    observation_time: datetime | None = None

    @field_validator("source_latitude", mode="before")
    @classmethod
    def validate_source_lat(cls, v: Any) -> float:
        return _validate_coordinate_precision(v, "source_latitude", -90.0, 90.0)

    @field_validator("source_longitude", mode="before")
    @classmethod
    def validate_source_lon(cls, v: Any) -> float:
        return _validate_coordinate_precision(v, "source_longitude", -180.0, 180.0)
