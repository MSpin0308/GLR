"""WebSocket endpoint for real-time activity streaming"""

import asyncio
import json
import os
import logging
from datetime import datetime, timezone
from typing import Set, Dict, Any
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from pathlib import Path
import subprocess

logger = logging.getLogger(__name__)

activity_router = APIRouter()

# Store active WebSocket connections
active_connections: Set[WebSocket] = set()

# Configuration
LOGS_DIR = "/tmp/clawdbot"
SUPERVISOR_LOGS = "/var/log/supervisor"


class ActivityManager:
    """Manages real-time activity streaming"""
    
    def __init__(self):
        self.connections: Set[WebSocket] = set()
        self.last_log_position: Dict[str, int] = {}
        self._running = False
        self._task = None
    
    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.connections.add(websocket)
        logger.info(f"WebSocket connected. Total: {len(self.connections)}")
        
        # Send initial status
        await self.send_status_update(websocket)
        
        # Start monitoring if not running
        if not self._running:
            self._running = True
            self._task = asyncio.create_task(self._monitor_loop())
    
    async def disconnect(self, websocket: WebSocket):
        self.connections.discard(websocket)
        logger.info(f"WebSocket disconnected. Total: {len(self.connections)}")
        
        # Stop monitoring if no connections
        if not self.connections and self._running:
            self._running = False
            if self._task:
                self._task.cancel()
                self._task = None
    
    async def broadcast(self, message: dict):
        """Broadcast message to all connected clients"""
        if not self.connections:
            return
        
        data = json.dumps(message)
        disconnected = set()
        
        for connection in self.connections:
            try:
                await connection.send_text(data)
            except Exception as e:
                logger.error(f"Failed to send to websocket: {e}")
                disconnected.add(connection)
        
        # Clean up disconnected clients
        for conn in disconnected:
            self.connections.discard(conn)
    
    async def send_status_update(self, websocket: WebSocket):
        """Send current system status"""
        try:
            # Get gateway status
            result = subprocess.run(
                ["supervisorctl", "status", "clawdbot-gateway"],
                capture_output=True, text=True, timeout=5
            )
            gateway_running = "RUNNING" in result.stdout
            
            # Get recent activity
            activities = await self._get_recent_activities(5)
            
            await websocket.send_text(json.dumps({
                "type": "status",
                "gateway_running": gateway_running,
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "recent_activities": activities
            }))
        except Exception as e:
            logger.error(f"Failed to send status: {e}")
    
    async def _monitor_loop(self):
        """Background loop to monitor logs and broadcast updates"""
        while self._running:
            try:
                # Check for new log entries
                new_entries = await self._get_new_log_entries()
                
                if new_entries:
                    for entry in new_entries:
                        await self.broadcast({
                            "type": "activity",
                            "data": entry,
                            "timestamp": datetime.now(timezone.utc).isoformat()
                        })
                
                # Send periodic heartbeat
                await self.broadcast({
                    "type": "heartbeat",
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                    "connections": len(self.connections)
                })
                
                await asyncio.sleep(2)  # Check every 2 seconds
                
            except asyncio.CancelledError:
                break
            except Exception as e:
                logger.error(f"Monitor loop error: {e}")
                await asyncio.sleep(5)
    
    async def _get_new_log_entries(self) -> list:
        """Get new log entries since last check"""
        entries = []
        
        # Check clawdbot daily log
        today = datetime.now().strftime("%Y-%m-%d")
        log_file = os.path.join(LOGS_DIR, f"clawdbot-{today}.log")
        
        if os.path.exists(log_file):
            try:
                current_pos = self.last_log_position.get(log_file, 0)
                
                with open(log_file, 'r') as f:
                    f.seek(0, 2)  # Go to end
                    end_pos = f.tell()
                    
                    if end_pos > current_pos:
                        f.seek(current_pos)
                        new_lines = f.read()
                        self.last_log_position[log_file] = end_pos
                        
                        for line in new_lines.strip().split('\n'):
                            if line:
                                try:
                                    entry = json.loads(line)
                                    entries.append({
                                        "source": "gateway",
                                        "level": "INFO",
                                        "message": entry.get("1", str(entry)),
                                        "raw": entry
                                    })
                                except json.JSONDecodeError:
                                    entries.append({
                                        "source": "gateway",
                                        "level": "INFO",
                                        "message": line
                                    })
            except Exception as e:
                logger.error(f"Error reading log file: {e}")
        
        return entries[-10:]  # Return max 10 entries per check
    
    async def _get_recent_activities(self, count: int = 10) -> list:
        """Get recent activity entries"""
        activities = []
        
        today = datetime.now().strftime("%Y-%m-%d")
        log_file = os.path.join(LOGS_DIR, f"clawdbot-{today}.log")
        
        if os.path.exists(log_file):
            try:
                result = subprocess.run(
                    ["tail", "-n", str(count), log_file],
                    capture_output=True, text=True, timeout=5
                )
                
                for line in result.stdout.strip().split('\n'):
                    if line:
                        try:
                            entry = json.loads(line)
                            activities.append({
                                "timestamp": entry.get("time", ""),
                                "message": entry.get("1", str(entry)),
                                "type": "log"
                            })
                        except json.JSONDecodeError:
                            activities.append({
                                "timestamp": "",
                                "message": line,
                                "type": "log"
                            })
            except Exception as e:
                logger.error(f"Error getting recent activities: {e}")
        
        return activities


# Global activity manager
activity_manager = ActivityManager()


@activity_router.websocket("/ws/activity")
async def activity_websocket(websocket: WebSocket):
    """WebSocket endpoint for real-time activity streaming"""
    await activity_manager.connect(websocket)
    
    try:
        while True:
            # Wait for messages from client (ping/pong, commands)
            try:
                data = await asyncio.wait_for(websocket.receive_text(), timeout=30)
                message = json.loads(data)
                
                if message.get("type") == "ping":
                    await websocket.send_text(json.dumps({
                        "type": "pong",
                        "timestamp": datetime.now(timezone.utc).isoformat()
                    }))
                elif message.get("type") == "refresh":
                    await activity_manager.send_status_update(websocket)
                    
            except asyncio.TimeoutError:
                # Send keepalive
                await websocket.send_text(json.dumps({
                    "type": "keepalive",
                    "timestamp": datetime.now(timezone.utc).isoformat()
                }))
                
    except WebSocketDisconnect:
        await activity_manager.disconnect(websocket)
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        await activity_manager.disconnect(websocket)


# HTTP fallback for activity feed
@activity_router.get("/api/activity/recent")
async def get_recent_activity(limit: int = 20):
    """Get recent activity (HTTP fallback for WebSocket)"""
    activities = await activity_manager._get_recent_activities(limit)
    return {
        "activities": activities,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }


@activity_router.post("/api/activity/event")
async def post_activity_event(event: dict):
    """Post a custom activity event (for internal use)"""
    await activity_manager.broadcast({
        "type": "custom",
        "data": event,
        "timestamp": datetime.now(timezone.utc).isoformat()
    })
    return {"ok": True}
