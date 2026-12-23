"""Pydantic response schemas for every portfolio API endpoint.

Validating YAML files through these models catches typos or missing fields right
away instead of letting broken shapes leak into the React panels.
"""

import datetime as dt
import re
from typing import Annotated, Any

from pydantic import BaseModel, BeforeValidator

_YM = re.compile(r"^\d{4}-\d{2}$")
_LOOSE = re.compile(r"^(\d{4})-(\d{1,2})(?:-\d{1,2})?")


def _to_ym(value: Any) -> Any:
    """Normalize YAML date values to 'YYYY-MM'.

    PyYAML automatically parses unquoted full dates like `2026-07-15` into
    `datetime.date` objects, while `2026-07` stays a plain string. Handling both
    here lets the YAML files stay natural to edit without quoting every date.
    """
    if value is None:
        return None
    if isinstance(value, (dt.date, dt.datetime)):
        return f"{value.year:04d}-{value.month:02d}"
    s = str(value).strip()
    if _YM.match(s):
        return s
    m = _LOOSE.match(s)
    if m:
        return f"{m.group(1)}-{int(m.group(2)):02d}"
    raise ValueError(f"invalid date {value!r}, expected YYYY-MM")


YearMonth = Annotated[str, BeforeValidator(_to_ym)]
OptYearMonth = Annotated[str | None, BeforeValidator(_to_ym)]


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


class Job(BaseModel):
    id: str
    company: str
    role: str
    location: str | None = None
    start: YearMonth
    end: OptYearMonth = None  # None = current role
    highlights: list[str] = []
    stack: list[str] = []
    project_id: str | None = None  # optional deep-link to a matching project card


class Education(BaseModel):
    school: str
    degree: str
    location: str | None = None
    gpa: str | None = None
    rank: str | None = None
    end: YearMonth
    expected: bool = False
    coursework: list[str] = []


class Experience(BaseModel):
    jobs: list[Job] = []
    education: list[Education] = []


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


class StackGroup(BaseModel):
    category: str
    items: list[str]


class LearningArea(BaseModel):
    area: str
    topics: list[str]


class Skills(BaseModel):
    stack: list[StackGroup] = []
    learning: list[LearningArea] = []


class Repo(BaseModel):
    name: str
    description: str | None = None
    url: str
    language: str | None = None
    stars: int = 0
    pushed_at: str
    topics: list[str] = []
