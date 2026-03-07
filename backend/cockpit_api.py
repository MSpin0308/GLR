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


@cockpit_router.put("/state")
async def update_cockpit_state(updates: dict):
    """Update cockpit state (used by Wednesday and agents to push live data)"""
    if not os.path.exists(STATE_FILE):
        os.makedirs(os.path.dirname(STATE_FILE), exist_ok=True)
        current = {}
    else:
        try:
            with open(STATE_FILE, 'r') as f:
                current = json.load(f)
        except:
            current = {}
    
    # Merge updates into current state
    current.update(updates)
    current["updated_at"] = __import__('datetime').datetime.now(__import__('datetime').timezone.utc).isoformat()
    
    with open(STATE_FILE, 'w') as f:
        json.dump(current, f, indent=2)
    
    return {"ok": True, "message": "State updated"}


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


# ============== GLRS Site Serving ==============
from fastapi.staticfiles import StaticFiles
import os

GLRS_STATIC = os.path.join(os.path.dirname(__file__), "static", "glrs")


@cockpit_router.get("/glrs/{path:path}")
async def serve_glrs(path: str = ""):
    """Serve the GLRS Lovable site"""
    filepath = os.path.join(GLRS_STATIC, path) if path else os.path.join(GLRS_STATIC, "index.html")
    if os.path.exists(filepath) and os.path.isfile(filepath):
        ext = os.path.splitext(filepath)[1]
        content_types = {'.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css',
                         '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
                         '.xml': 'application/xml', '.txt': 'text/plain', '.json': 'application/json'}
        headers = {}
        # No-cache for HTML to always get latest bundle references
        if ext == '.html':
            headers = {"Cache-Control": "no-cache, no-store, must-revalidate", "Pragma": "no-cache"}
        return FileResponse(filepath, media_type=content_types.get(ext, 'application/octet-stream'), headers=headers)
    # SPA fallback
    return FileResponse(os.path.join(GLRS_STATIC, "index.html"), media_type="text/html",
                       headers={"Cache-Control": "no-cache, no-store, must-revalidate", "Pragma": "no-cache"})


@cockpit_router.get("/glrs")
async def serve_glrs_root():
    """Serve GLRS site root"""
    return FileResponse(os.path.join(GLRS_STATIC, "index.html"), media_type="text/html")
