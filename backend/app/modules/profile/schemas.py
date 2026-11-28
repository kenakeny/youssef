"""Pydantic models for the profile content."""

from pydantic import BaseModel


class Link(BaseModel):
    label: str
    url: str
    icon: str


class Profile(BaseModel):
    name: str
    title: str
    tagline: str
    about: str
    location: str | None = None
    email: str | None = None
    links: list[Link] = []
