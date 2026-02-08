"""Cockpit API - Serves cockpit state and static files"""

import os
import json
import logging
from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse, HTMLResponse

logger = logging.getLogger(__name__)

cockpit_router = APIRouter(prefix="/api/cockpit")

STATE_FILE = "/root/clawd/state/cockpit-state.json"
STATIC_DIR = os.path.join(os.path.dirname(__file__), "static", "cockpit")


@cockpit_router.get("/state")
async def get_cockpit_state():
    """Read-only access to cockpit-state.json"""
    if not os.path.exists(STATE_FILE):
        raise HTTPException(status_code=404, detail="State file not found")
    try:
        with open(STATE_FILE, 'r') as f:
            return json.load(f)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@cockpit_router.get("/ui/{filename}")
async def serve_cockpit_file(filename: str):
    """Serve cockpit static files"""
    filepath = os.path.join(STATIC_DIR, filename)
    if not os.path.exists(filepath):
        raise HTTPException(status_code=404, detail="File not found")
    
    content_types = {
        '.html': 'text/html',
        '.js': 'application/javascript',
        '.css': 'text/css'
    }
    ext = os.path.splitext(filename)[1]
    return FileResponse(filepath, media_type=content_types.get(ext, 'application/octet-stream'))


@cockpit_router.get("/ui")
async def serve_cockpit_index():
    """Serve cockpit index.html"""
    filepath = os.path.join(STATIC_DIR, "index.html")
    if not os.path.exists(filepath):
        raise HTTPException(status_code=404, detail="Cockpit not found")
    return FileResponse(filepath, media_type='text/html')
