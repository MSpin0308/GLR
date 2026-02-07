"""Agent Hub API - Agent-to-agent coordination and task delegation"""

import os
import json
import asyncio
import logging
from datetime import datetime, timezone
from typing import Optional, List
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

logger = logging.getLogger(__name__)

# Configuration
CLAWDBOT_WRAPPER = "/root/run_clawdbot.sh"
AGENT_HUB_FILE = os.path.expanduser("~/.clawdbot/agent_hub.json")

agenthub_router = APIRouter(prefix="/api/mission/hub")


class AgentMessage(BaseModel):
    from_agent: str
    to_agent: str
    message: str
    priority: str = "normal"  # low, normal, high, urgent
    context: Optional[dict] = None


class TaskHandoff(BaseModel):
    from_agent: str
    to_agent: str
    task_description: str
    context: Optional[str] = None
    priority: str = "normal"


class AgentCoordination(BaseModel):
    coordinator: str = "main"
    agents: List[str]
    task: str
    strategy: str = "sequential"  # sequential, parallel, round-robin


def load_hub_data() -> dict:
    """Load agent hub data"""
    if not os.path.exists(AGENT_HUB_FILE):
        return {
            "conversations": [],
            "handoffs": [],
            "coordination_sessions": []
        }
    try:
        with open(AGENT_HUB_FILE, 'r') as f:
            return json.load(f)
    except Exception as e:
        logger.error(f"Failed to load hub data: {e}")
        return {"conversations": [], "handoffs": [], "coordination_sessions": []}


def save_hub_data(data: dict):
    """Save agent hub data"""
    os.makedirs(os.path.dirname(AGENT_HUB_FILE), exist_ok=True)
    with open(AGENT_HUB_FILE, 'w') as f:
        json.dump(data, f, indent=2)


@agenthub_router.get("/status")
async def get_hub_status():
    """Get agent hub status and statistics"""
    data = load_hub_data()
    
    # Count active conversations
    recent_convos = [c for c in data.get("conversations", []) 
                     if c.get("status") == "active"]
    
    # Count pending handoffs
    pending_handoffs = [h for h in data.get("handoffs", [])
                        if h.get("status") == "pending"]
    
    return {
        "active_conversations": len(recent_convos),
        "pending_handoffs": len(pending_handoffs),
        "total_messages": sum(len(c.get("messages", [])) for c in data.get("conversations", [])),
        "total_handoffs": len(data.get("handoffs", [])),
        "coordination_sessions": len(data.get("coordination_sessions", []))
    }


@agenthub_router.get("/conversations")
async def get_conversations(limit: int = 20, agent: Optional[str] = None):
    """Get agent-to-agent conversations"""
    data = load_hub_data()
    convos = data.get("conversations", [])
    
    if agent:
        convos = [c for c in convos 
                  if agent in c.get("participants", [])]
    
    # Sort by most recent
    convos.sort(key=lambda x: x.get("updated_at", ""), reverse=True)
    
    return {
        "conversations": convos[:limit],
        "total": len(convos)
    }


@agenthub_router.post("/message")
async def send_agent_message(msg: AgentMessage):
    """Send a message between agents"""
    data = load_hub_data()
    
    # Find or create conversation
    conversation_id = f"{min(msg.from_agent, msg.to_agent)}_{max(msg.from_agent, msg.to_agent)}"
    conversation = None
    
    for convo in data["conversations"]:
        if convo.get("id") == conversation_id:
            conversation = convo
            break
    
    if not conversation:
        conversation = {
            "id": conversation_id,
            "participants": [msg.from_agent, msg.to_agent],
            "messages": [],
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat(),
            "status": "active"
        }
        data["conversations"].append(conversation)
    
    # Add message
    message_entry = {
        "id": f"msg_{int(datetime.now().timestamp() * 1000)}",
        "from": msg.from_agent,
        "to": msg.to_agent,
        "content": msg.message,
        "priority": msg.priority,
        "context": msg.context,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
    conversation["messages"].append(message_entry)
    conversation["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    save_hub_data(data)
    
    return {
        "ok": True,
        "message_id": message_entry["id"],
        "conversation_id": conversation_id
    }


@agenthub_router.post("/handoff")
async def create_task_handoff(handoff: TaskHandoff):
    """Create a task handoff between agents"""
    data = load_hub_data()
    
    handoff_entry = {
        "id": f"handoff_{int(datetime.now().timestamp() * 1000)}",
        "from_agent": handoff.from_agent,
        "to_agent": handoff.to_agent,
        "task": handoff.task_description,
        "context": handoff.context,
        "priority": handoff.priority,
        "status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "accepted_at": None,
        "completed_at": None,
        "result": None
    }
    
    data["handoffs"].append(handoff_entry)
    save_hub_data(data)
    
    return {
        "ok": True,
        "handoff": handoff_entry
    }


@agenthub_router.get("/handoffs")
async def get_handoffs(status: Optional[str] = None, agent: Optional[str] = None):
    """Get task handoffs"""
    data = load_hub_data()
    handoffs = data.get("handoffs", [])
    
    if status:
        handoffs = [h for h in handoffs if h.get("status") == status]
    
    if agent:
        handoffs = [h for h in handoffs 
                    if h.get("from_agent") == agent or h.get("to_agent") == agent]
    
    # Sort by created_at
    handoffs.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    
    return {
        "handoffs": handoffs,
        "total": len(handoffs)
    }


@agenthub_router.put("/handoffs/{handoff_id}")
async def update_handoff(handoff_id: str, status: str, result: Optional[str] = None):
    """Update handoff status"""
    data = load_hub_data()
    
    for handoff in data.get("handoffs", []):
        if handoff.get("id") == handoff_id:
            handoff["status"] = status
            if status == "accepted":
                handoff["accepted_at"] = datetime.now(timezone.utc).isoformat()
            elif status in ["completed", "failed"]:
                handoff["completed_at"] = datetime.now(timezone.utc).isoformat()
                if result:
                    handoff["result"] = result
            
            save_hub_data(data)
            return {"ok": True, "handoff": handoff}
    
    raise HTTPException(status_code=404, detail="Handoff not found")


@agenthub_router.post("/coordinate")
async def coordinate_agents(coord: AgentCoordination):
    """Coordinate multiple agents on a task"""
    data = load_hub_data()
    
    session = {
        "id": f"coord_{int(datetime.now().timestamp() * 1000)}",
        "coordinator": coord.coordinator,
        "agents": coord.agents,
        "task": coord.task,
        "strategy": coord.strategy,
        "status": "active",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "steps": [],
        "results": {}
    }
    
    data["coordination_sessions"].append(session)
    save_hub_data(data)
    
    return {
        "ok": True,
        "session": session,
        "message": f"Coordination session created with {len(coord.agents)} agents using {coord.strategy} strategy"
    }


@agenthub_router.get("/coordination/{session_id}")
async def get_coordination_session(session_id: str):
    """Get coordination session details"""
    data = load_hub_data()
    
    for session in data.get("coordination_sessions", []):
        if session.get("id") == session_id:
            return session
    
    raise HTTPException(status_code=404, detail="Session not found")


@agenthub_router.post("/delegate")
async def delegate_to_agent(
    task: str,
    target_agent: str = "main",
    context: Optional[str] = None,
    thinking: str = "medium"
):
    """Delegate a task to a specific agent and get response"""
    if not os.path.exists(CLAWDBOT_WRAPPER):
        raise HTTPException(status_code=503, detail="Clawdbot not available")
    
    # Build the message with context
    full_message = task
    if context:
        full_message = f"Context: {context}\n\nTask: {task}"
    
    cmd = [
        CLAWDBOT_WRAPPER, "agent",
        "--message", full_message,
        "--agent", target_agent,
        "--thinking", thinking,
        "--json"
    ]
    
    try:
        process = await asyncio.create_subprocess_exec(
            *cmd,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
            env={**os.environ, "NO_COLOR": "1"}
        )
        
        stdout, stderr = await asyncio.wait_for(
            process.communicate(),
            timeout=120
        )
        
        stdout_text = stdout.decode('utf-8', errors='ignore').strip()
        
        if process.returncode != 0:
            return {
                "ok": False,
                "agent": target_agent,
                "error": stderr.decode('utf-8', errors='ignore') or "Agent failed"
            }
        
        # Parse response
        try:
            json_start = stdout_text.find('{')
            json_end = stdout_text.rfind('}') + 1
            if json_start >= 0 and json_end > json_start:
                result = json.loads(stdout_text[json_start:json_end])
                
                # Extract text from nested structure
                response_text = None
                if result.get("result") and isinstance(result["result"], dict):
                    payloads = result["result"].get("payloads", [])
                    if payloads:
                        texts = [p.get("text", "") for p in payloads if p.get("text")]
                        if texts:
                            response_text = "\n".join(texts)
                
                if not response_text:
                    response_text = result.get("response") or result.get("message") or stdout_text
                
                return {
                    "ok": True,
                    "agent": target_agent,
                    "response": response_text,
                    "run_id": result.get("runId")
                }
        except json.JSONDecodeError:
            pass
        
        return {
            "ok": True,
            "agent": target_agent,
            "response": stdout_text
        }
        
    except asyncio.TimeoutError:
        return {
            "ok": False,
            "agent": target_agent,
            "error": "Agent timed out"
        }
    except Exception as e:
        return {
            "ok": False,
            "agent": target_agent,
            "error": str(e)
        }


@agenthub_router.get("/capabilities")
async def get_agent_capabilities():
    """Get capabilities of each configured agent"""
    config_file = os.path.expanduser("~/.clawdbot/clawdbot.json")
    
    capabilities = {
        "main": {
            "name": "Wednesday (Main)",
            "specializations": ["General tasks", "Complex reasoning", "Multi-step problems"],
            "model": "claude-sonnet-4-5",
            "recommended_for": ["Primary conversations", "Important decisions", "Creative tasks"]
        },
        "research": {
            "name": "Research Agent",
            "specializations": ["Information gathering", "Web searches", "Data analysis"],
            "model": "deepseek-chat",
            "recommended_for": ["Research tasks", "Fact-checking", "Background information"]
        },
        "quick-tasks": {
            "name": "Quick Tasks Agent",
            "specializations": ["Simple queries", "Quick lookups", "Fast responses"],
            "model": "gemini-flash",
            "recommended_for": ["Simple questions", "Quick calculations", "Brief responses"]
        }
    }
    
    # Try to read actual config
    try:
        if os.path.exists(config_file):
            with open(config_file, 'r') as f:
                config = json.load(f)
            
            agents_config = config.get("agents", {})
            for agent_id, agent_data in agents_config.items():
                if agent_id != "defaults" and agent_id in capabilities:
                    model = agent_data.get("model", {}).get("primary", "")
                    if model:
                        capabilities[agent_id]["model"] = model
    except Exception as e:
        logger.error(f"Failed to read agent config: {e}")
    
    return {"capabilities": capabilities}
