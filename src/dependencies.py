"""Shared FastAPI dependencies."""

from fastapi import Request

from src.config import Settings


def get_settings(request: Request) -> Settings:
    """Return the Settings instance attached to the FastAPI app."""
    return request.app.state.settings
