"""Agent Bridge API — Connects the GLRS Lovable site to the Wednesday agent system.
This provides endpoints that the Lovable frontend calls to communicate with agents."""

import os
import json
import asyncio
import logging
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

logger = logging.getLogger(__name__)

bridge_router = APIRouter(prefix="/api/bridge")

CLAWDBOT_WRAPPER = "/root/run_clawdbot.sh"


class AgentChatRequest(BaseModel):
    message: str
    agent: str = "main"
    session_id: Optional[str] = None
    context: Optional[dict] = None  # page context (case_id, page_name, user_role, case_summary)


class AgentChatResponse(BaseModel):
    response: str
    agent: str
    session_id: Optional[str] = None
    timestamp: str
    success: bool


async def _call_agent(message: str, agent: str = "main", session_id: Optional[str] = None):
    """Call a clawdbot agent and return clean text response"""
    if not os.path.exists(CLAWDBOT_WRAPPER):
        return {"success": False, "response": "Agent system unavailable", "session_id": None}

    cmd = [CLAWDBOT_WRAPPER, "agent", "--message", message, "--agent", agent, "--thinking", "off", "--json"]
    if session_id:
        cmd.extend(["--session-id", session_id])

    try:
        process = await asyncio.create_subprocess_exec(
            *cmd, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE,
            env={**os.environ, "NO_COLOR": "1"}
        )
        stdout, stderr = await asyncio.wait_for(process.communicate(), timeout=45)
        stdout_text = stdout.decode('utf-8', errors='ignore').strip()

        if process.returncode != 0:
            return {"success": False, "response": "Agent error", "session_id": None}

        # Parse response
        try:
            json_start = stdout_text.find('{')
            json_end = stdout_text.rfind('}') + 1
            if json_start >= 0 and json_end > json_start:
                result = json.loads(stdout_text[json_start:json_end])

                # Extract text from payloads
                response_text = None
                payloads = result.get("payloads", [])
                if payloads:
                    texts = [p.get("text", "") for p in payloads if p.get("text")]
                    if texts:
                        response_text = "\n".join(texts)

                if not response_text and result.get("result"):
                    payloads = result["result"].get("payloads", [])
                    if payloads:
                        texts = [p.get("text", "") for p in payloads if p.get("text")]
                        if texts:
                            response_text = "\n".join(texts)

                if not response_text:
                    response_text = result.get("response") or result.get("message") or result.get("text") or "Agent responded but no text found."

                sid = result.get("meta", {}).get("agentMeta", {}).get("sessionId") or result.get("sessionId")
                return {"success": True, "response": response_text, "session_id": sid}
        except json.JSONDecodeError:
            pass

        return {"success": True, "response": stdout_text if not stdout_text.startswith('{') else "Response received.", "session_id": None}

    except asyncio.TimeoutError:
        return {"success": False, "response": "Agent timed out", "session_id": None}
    except Exception as e:
        return {"success": False, "response": str(e), "session_id": None}


@bridge_router.post("/chat", response_model=AgentChatResponse)
async def bridge_chat(request: AgentChatRequest):
    """Chat with any GLRS agent from the Lovable site"""
    # Build context-aware message if page context provided
    message = request.message
    if request.context:
        ctx_parts = []
        if request.context.get("case_summary"):
            ctx_parts.append(f"Active case: {request.context['case_summary']}")
        elif request.context.get("case_id"):
            ctx_parts.append(f"Case: {request.context['case_id']}")
        if request.context.get("page_name"):
            ctx_parts.append(f"Page: {request.context['page_name']}")
        if request.context.get("user_role"):
            ctx_parts.append(f"User role: {request.context['user_role']}")
        if ctx_parts:
            message = f"[Context: {', '.join(ctx_parts)}]\n{message}"

    result = await _call_agent(message, request.agent, request.session_id)

    return AgentChatResponse(
        response=result["response"],
        agent=request.agent,
        session_id=result.get("session_id"),
        timestamp=datetime.now(timezone.utc).isoformat(),
        success=result["success"]
    )


@bridge_router.get("/agents")
async def bridge_list_agents():
    """List available agents for the Lovable site"""
    metadata_file = os.path.expanduser("~/.clawdbot/weekly_ai_metadata.json")
    config_file = os.path.expanduser("~/.clawdbot/clawdbot.json")

    agents = []
    metadata = {}
    try:
        if os.path.exists(metadata_file):
            with open(metadata_file, 'r') as f:
                metadata = json.load(f)
    except:
        pass

    try:
        if os.path.exists(config_file):
            with open(config_file, 'r') as f:
                config = json.load(f)
            for a in config.get("agents", {}).get("list", []):
                aid = a.get("id", "")
                meta = metadata.get(aid, {})
                name = meta.get("name") or aid.replace("-", " ").title()
                if aid == "main":
                    name = "Wednesday"
                agents.append({
                    "id": aid,
                    "name": name,
                    "role": meta.get("role", ""),
                    "model": a.get("model", "").split("/")[-1],
                    "available_for_chat": aid in ("main", "success", "research", "quick-tasks")
                })
    except:
        pass

    return {"agents": agents, "total": len(agents)}


@bridge_router.get("/status")
async def bridge_status():
    """Health check for the agent bridge"""
    gateway_running = False
    try:
        import subprocess
        result = subprocess.run(["supervisorctl", "status", "clawdbot-gateway"],
                                capture_output=True, text=True, timeout=5)
        gateway_running = "RUNNING" in result.stdout
    except:
        pass

    return {
        "bridge": "online",
        "gateway": "online" if gateway_running else "offline",
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
