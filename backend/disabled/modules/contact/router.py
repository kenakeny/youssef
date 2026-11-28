"""Contact endpoints: submit a message and list messages (admin only)."""

import secrets

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from pydantic import BaseModel, EmailStr, Field

from app.core.config import Settings, get_settings

from . import service

router = APIRouter()


class ContactIn(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    message: str = Field(min_length=1, max_length=5000)
    website: str = ""  # honeypot


class ContactOut(BaseModel):
    id: int
    received_at: str


class MessageOut(BaseModel):
    id: int
    name: str
    email: str
    message: str
    received_at: str
    ip: str


@router.post("", status_code=201, response_model=ContactOut)
def submit(
    body: ContactIn, request: Request, settings: Settings = Depends(get_settings)
) -> ContactOut:
    ip = request.client.host if request.client else "unknown"
    if service.rate_limited(settings, ip):
        raise HTTPException(429, "Too many messages, try again later")
    if body.website.strip():  # bot: pretend success, store nothing
        return ContactOut(id=0, received_at=service.now_iso())
    new_id, received_at = service.insert_message(
        settings, body.name, str(body.email), body.message, ip
    )
    return ContactOut(id=new_id, received_at=received_at)


@router.get("/messages", response_model=list[MessageOut])
def messages(
    x_admin_token: str | None = Header(None),
    settings: Settings = Depends(get_settings),
) -> list[dict]:
    if not settings.admin_token:
        raise HTTPException(404, "Not Found")
    if not x_admin_token or not secrets.compare_digest(x_admin_token, settings.admin_token):
        raise HTTPException(401, "Invalid admin token")
    return service.list_messages(settings)
