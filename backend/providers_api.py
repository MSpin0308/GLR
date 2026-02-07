"""API endpoints for managing LLM providers and API keys"""

import os
import json
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import subprocess

# Configuration paths
CONFIG_DIR = os.path.expanduser("~/.clawdbot")
CONFIG_FILE = os.path.join(CONFIG_DIR, "clawdbot.json")

providers_router = APIRouter(prefix="/api/mission/providers")


class AddProviderRequest(BaseModel):
    provider_id: str
    base_url: str
    api: str
    models: List[Dict[str, Any]]


class UpdateApiKeyRequest(BaseModel):
    api_key: str


def load_config() -> dict:
    """Load clawdbot.json config"""
    if not os.path.exists(CONFIG_FILE):
        return {}
    try:
        with open(CONFIG_FILE, 'r') as f:
            return json.load(f)
    except:
        return {}


def save_config(config: dict):
    """Save clawdbot.json config"""
    os.makedirs(CONFIG_DIR, exist_ok=True)
    with open(CONFIG_FILE, 'w') as f:
        json.dump(config, f, indent=2)


def get_clawdbot_command():
    """Get path to clawdbot CLI"""
    paths = [
        "/root/run_clawdbot.sh",
        "/root/.clawdbot-bin/clawdbot",
        "/root/nodejs/bin/clawdbot"
    ]
    for p in paths:
        if os.path.exists(p):
            return p
    import shutil
    return shutil.which("clawdbot")


def run_clawdbot_command(args: List[str], timeout: int = 30) -> dict:
    """Run a clawdbot CLI command and return result"""
    cmd = get_clawdbot_command()
    if not cmd:
        return {"error": "clawdbot not found", "success": False}
    
    try:
        result = subprocess.run(
            [cmd] + args,
            capture_output=True,
            text=True,
            timeout=timeout
        )
        return {
            "success": result.returncode == 0,
            "stdout": result.stdout,
            "stderr": result.stderr,
            "returncode": result.returncode
        }
    except subprocess.TimeoutExpired:
        return {"error": "Command timed out", "success": False}
    except Exception as e:
        return {"error": str(e), "success": False}


@providers_router.get("")
async def get_providers():
    """Get all configured providers with their status"""
    config = load_config()
    providers_config = config.get("models", {}).get("providers", {})
    
    result = {}
    for provider_id, provider_data in providers_config.items():
        # Skip built-in Emergent providers
        if provider_id.startswith("emergent-"):
            continue
        
        api_key = provider_data.get("apiKey", "")
        has_key = bool(api_key and len(api_key) > 10)
        
        result[provider_id] = {
            "baseUrl": provider_data.get("baseUrl", ""),
            "api": provider_data.get("api", ""),
            "hasApiKey": has_key,
            "models": provider_data.get("models", [])
        }
    
    return {"providers": result}


@providers_router.post("/add")
async def add_provider(request: AddProviderRequest):
    """Add a new provider configuration"""
    config = load_config()
    
    if "models" not in config:
        config["models"] = {}
    if "providers" not in config["models"]:
        config["models"]["providers"] = {}
    
    # Format models for clawdbot
    formatted_models = []
    for model in request.models:
        formatted_model = {
            "id": model.get("id"),
            "name": model.get("name", model.get("id")),
            "reasoning": False,
            "input": ["text"],
            "contextWindow": model.get("contextWindow", 128000),
            "maxTokens": model.get("maxTokens", 8192)
        }
        if "cost" in model:
            formatted_model["cost"] = model["cost"]
        formatted_models.append(formatted_model)
    
    # Add provider
    config["models"]["providers"][request.provider_id] = {
        "baseUrl": request.base_url,
        "apiKey": "",  # Placeholder, will be set separately
        "api": request.api,
        "models": formatted_models
    }
    
    save_config(config)
    
    return {"ok": True, "message": f"Added provider {request.provider_id}"}


@providers_router.post("/{provider_id}/key")
async def update_api_key(provider_id: str, request: UpdateApiKeyRequest):
    """Update API key for a provider"""
    # Use clawdbot CLI for safety
    result = run_clawdbot_command([
        "config", "set",
        f"models.providers.{provider_id}.apiKey",
        request.api_key
    ])
    
    if result.get("success"):
        # Restart gateway to apply
        subprocess.run(["supervisorctl", "restart", "clawdbot-gateway"], capture_output=True)
        return {"ok": True, "message": f"API key updated for {provider_id}"}
    else:
        raise HTTPException(status_code=500, detail=result.get("stderr", "Failed to update API key"))


@providers_router.delete("/{provider_id}")
async def remove_provider(provider_id: str):
    """Remove a provider configuration"""
    config = load_config()
    
    providers = config.get("models", {}).get("providers", {})
    if provider_id not in providers:
        raise HTTPException(status_code=404, detail="Provider not found")
    
    # Don't allow removing Emergent providers
    if provider_id.startswith("emergent-"):
        raise HTTPException(status_code=400, detail="Cannot remove built-in Emergent providers")
    
    del providers[provider_id]
    save_config(config)
    
    # Restart gateway to apply
    subprocess.run(["supervisorctl", "restart", "clawdbot-gateway"], capture_output=True)
    
    return {"ok": True, "message": f"Removed provider {provider_id}"}
