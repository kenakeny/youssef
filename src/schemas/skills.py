"""Pydantic schemas for skills."""

from pydantic import BaseModel


class StackGroup(BaseModel):
    category: str
    items: list[str]


class LearningArea(BaseModel):
    area: str
    topics: list[str]


class Skills(BaseModel):
    stack: list[StackGroup] = []
    learning: list[LearningArea] = []
