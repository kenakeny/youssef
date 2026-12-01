"""Pydantic schemas for projects."""

from pydantic import BaseModel


class Project(BaseModel):
    id: str
    title: str
    summary: str
    description: str
    stack: list[str] = []
    repo_url: str | None = None
    demo_url: str | None = None
    featured: bool = False
    category: str | None = None
    highlight: str | None = None
