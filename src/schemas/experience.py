"""Pydantic schemas for experience and education."""

import datetime as dt
import re
from typing import Annotated, Any

from pydantic import BaseModel, BeforeValidator

_YM = re.compile(r"^\d{4}-\d{2}$")
_LOOSE = re.compile(r"^(\d{4})-(\d{1,2})(?:-\d{1,2})?")


def _to_ym(value: Any) -> Any:
    """Normalise YAML date-ish values (date/datetime/str) to 'YYYY-MM'."""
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


class Job(BaseModel):
    id: str
    company: str
    role: str
    location: str | None = None
    start: YearMonth
    end: OptYearMonth = None
    highlights: list[str] = []
    stack: list[str] = []
    project_id: str | None = None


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
