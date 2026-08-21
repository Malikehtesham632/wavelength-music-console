from pydantic import BaseModel, ConfigDict, field_validator
from datetime import datetime
from typing import Optional


def validate_password_strength(v: str) -> str:
    if len(v) < 6:
        raise ValueError("password must be at least 6 characters")
    return v


class UserCreate(BaseModel):
    username: str
    password: str

    @field_validator("username")
    @classmethod
    def username_not_blank(cls, v):
        v = v.strip()
        if not v:
            raise ValueError("username cannot be blank")
        return v

    @field_validator("password")
    @classmethod
    def password_min_length(cls, v):
        return validate_password_strength(v)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str
    is_admin: bool
    created_at: datetime
    last_login: Optional[datetime] = None


class Token(BaseModel):
    access_token: str
    token_type: str


class TrackCreate(BaseModel):
    spotify_url: str
    category: str
    note: Optional[str] = None

    @field_validator("category")
    @classmethod
    def category_not_blank(cls, v):
        v = v.strip()
        if not v:
            raise ValueError("category cannot be blank")
        if len(v) > 40:
            raise ValueError("category name is too long")
        return v


class TrackOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    spotify_url: str
    spotify_id: str
    spotify_type: str
    category: str
    category_slug: str
    title: Optional[str] = None
    thumbnail_url: Optional[str] = None
    note: Optional[str] = None
    created_at: datetime
    added_by: Optional[str] = None


class CategoryOut(BaseModel):
    slug: str
    name: str
    track_count: int


class LoginEventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username_attempted: str
    success: bool
    ip_address: Optional[str] = None
    created_at: datetime


class AdminPasswordReset(BaseModel):
    new_password: str

    @field_validator("new_password")
    @classmethod
    def password_min_length(cls, v):
        return validate_password_strength(v)
