"""
Pydantic Schemas — Request / Response
@spec SPEC-API-001
"""

from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


# ── Auth ──────────────────────────────────────

class RegisterRequest(BaseModel):
    username: str = Field(min_length=3, max_length=50)
    password: str = Field(min_length=6, max_length=128)


class LoginRequest(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserResponse(BaseModel):
    id: int
    username: str
    created_at: datetime

    model_config = {"from_attributes": True}


# ── Save ──────────────────────────────────────

class SaveRequest(BaseModel):
    slot: int = Field(ge=1, le=3)
    game_state: dict[str, Any]


class SaveResponse(BaseModel):
    message: str
    slot: int
    hash: str
    saved_at: datetime


class LoadResponse(BaseModel):
    slot: int
    game_state: dict[str, Any]
    hash: str
    saved_at: datetime


class SaveListItem(BaseModel):
    slot: int
    hash: str
    saved_at: datetime


class SaveListResponse(BaseModel):
    saves: list[SaveListItem]
