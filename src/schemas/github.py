"""Pydantic schemas for GitHub repositories."""

from pydantic import BaseModel


class Repo(BaseModel):
    name: str
    description: str | None = None
    url: str
    language: str | None = None
    stars: int = 0
    pushed_at: str
    topics: list[str] = []
