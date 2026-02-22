"""
SQLAlchemy Models — User, SaveData
@spec SPEC-API-001
"""

from datetime import datetime, timezone

from sqlalchemy import Column, Integer, String, DateTime, JSON, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship

from app.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, autoincrement=True)
    username = Column(String(50), unique=True, nullable=False, index=True)
    password_hash = Column(String(128), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    saves = relationship("SaveData", back_populates="user", cascade="all, delete-orphan")


class SaveData(Base):
    __tablename__ = "save_data"
    __table_args__ = (UniqueConstraint("user_id", "slot", name="uq_user_slot"),)

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    slot = Column(Integer, nullable=False)
    game_state = Column(JSON, nullable=False)
    data_hash = Column(String(64), nullable=False)
    saved_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="saves")
