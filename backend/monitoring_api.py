"""Monitoring API - Real system health metrics and service status"""

import os
import json
import subprocess
import logging
from datetime import datetime, timezone
from fastapi import APIRouter

logger = logging.getLogger(__name__)

monitoring_router = APIRouter(prefix="/api/mission/monitoring")


def _get_supervisor_services():
    """Get real supervisor service statuses"""
    services = []
    try:
        result = subprocess.run(
            ["supervisorctl", "status"],
            capture_output=True, text=True, timeout=5
        )
        for line in result.stdout.strip().split('\n'):
            if not line.strip():
                continue
            parts = line.split()
            if len(parts) >= 2:
                name = parts[0]
                status = parts[1].lower()
                pid = None
                uptime = None
                for i, p in enumerate(parts):
                    if p == 'pid':
                        try:
                            pid = int(parts[i + 1].rstrip(','))
                        except (IndexError, ValueError):
                            pass
                    if p == 'uptime':
                        try:
                            uptime = parts[i + 1]
                        except IndexError:
                            pass
                services.append({
                    "id": name,
                    "name": name.replace('-', ' ').title(),
                    "status": "running" if status == "running" else "stopped",
                    "pid": pid,
                    "uptime": uptime
                })
    except Exception as e:
        logger.error(f"Failed to get supervisor status: {e}")
    return services


def _get_system_metrics():
    """Get real system metrics from /proc"""
    metrics = {"cpu_percent": 0, "memory_used_mb": 0, "memory_total_mb": 0, "memory_percent": 0,
               "disk_used_gb": 0, "disk_total_gb": 0, "disk_percent": 0, "load_avg": [0, 0, 0]}

    # CPU usage from /proc/stat (simple snapshot)
    try:
        with open('/proc/loadavg', 'r') as f:
            parts = f.read().split()
            metrics["load_avg"] = [float(parts[0]), float(parts[1]), float(parts[2])]
            # Rough CPU percent from 1-min load avg
            try:
                cpu_count = os.cpu_count() or 1
                metrics["cpu_percent"] = round(min(metrics["load_avg"][0] / cpu_count * 100, 100), 1)
            except:
                pass
    except:
        pass

    # Memory from /proc/meminfo
    try:
        meminfo = {}
        with open('/proc/meminfo', 'r') as f:
            for line in f:
                parts = line.split(':')
                if len(parts) == 2:
                    key = parts[0].strip()
                    val = parts[1].strip().split()[0]
                    meminfo[key] = int(val)
        total_kb = meminfo.get('MemTotal', 0)
        available_kb = meminfo.get('MemAvailable', meminfo.get('MemFree', 0))
        used_kb = total_kb - available_kb
        metrics["memory_total_mb"] = round(total_kb / 1024, 0)
        metrics["memory_used_mb"] = round(used_kb / 1024, 0)
        metrics["memory_percent"] = round(used_kb / total_kb * 100, 1) if total_kb > 0 else 0
    except:
        pass

    # Disk usage
    try:
        stat = os.statvfs('/')
        total = stat.f_blocks * stat.f_frsize
        free = stat.f_bavail * stat.f_frsize
        used = total - free
        metrics["disk_total_gb"] = round(total / (1024 ** 3), 1)
        metrics["disk_used_gb"] = round(used / (1024 ** 3), 1)
        metrics["disk_percent"] = round(used / total * 100, 1) if total > 0 else 0
    except:
        pass

    return metrics


def _get_agent_health():
    """Check health of configured agents"""
    config_file = os.path.expanduser("~/.clawdbot/clawdbot.json")
    agents_count = 0
    try:
        if os.path.exists(config_file):
            with open(config_file, 'r') as f:
                config = json.load(f)
            agents_count = len(config.get("agents", {}).get("list", []))
    except:
        pass
    return {"total_agents": agents_count}


@monitoring_router.get("/health")
async def get_system_health():
    """Get comprehensive system health"""
    services = _get_supervisor_services()
    metrics = _get_system_metrics()
    agent_health = _get_agent_health()

    running_count = sum(1 for s in services if s["status"] == "running")
    total_count = len(services)

    health_status = "healthy"
    if running_count < total_count:
        health_status = "degraded"
    if running_count == 0:
        health_status = "critical"

    return {
        "status": health_status,
        "services": {
            "running": running_count,
            "total": total_count,
            "list": services
        },
        "metrics": metrics,
        "agents": agent_health,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }


@monitoring_router.get("/services")
async def get_services():
    """Get supervisor service statuses"""
    services = _get_supervisor_services()
    return {"services": services}


@monitoring_router.get("/metrics")
async def get_metrics():
    """Get system metrics"""
    return _get_system_metrics()
