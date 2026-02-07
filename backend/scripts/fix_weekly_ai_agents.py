#!/usr/bin/env python3
"""
Weekly AI Agent Builder - Fixed Version
Creates agents with valid Clawdbot schema
"""

import json
import os
from pathlib import Path

# Configuration
CLAWDBOT_CONFIG = os.path.expanduser("~/.clawdbot/clawdbot.json")
WORKSPACES_BASE = "/root/weekly-ai"
AGENT_METADATA_FILE = os.path.expanduser("~/.clawdbot/weekly_ai_metadata.json")

# Agent definitions
AGENTS = [
    # (id, name, model, reports_to, role_summary)
    # EXECUTIVE CORE
    ("saturday", "Saturday", "emergent-claude/claude-sonnet-4-5", "wednesday", "Chief Strategy Officer"),
    ("sunday", "Sunday", "emergent-claude/claude-sonnet-4-5", "wednesday", "Chief R&D Officer"),
    
    # CONTROL TOWER
    ("pmo", "PMO", "emergent-claude/claude-sonnet-4-5", "wednesday", "Chief of Staff"),
    ("control", "Control", "emergent-claude/claude-sonnet-4-5", "wednesday", "Mission Control Architect"),
    ("sentinel", "Sentinel", "emergent-claude/claude-opus-4-5", "wednesday+matt", "Security & Compliance"),
    ("reliability", "Reliability", "emergent-claude/claude-sonnet-4-5", "thursday+sentinel", "QA / Release Gate"),
    ("keeper", "Keeper", "openrouter/deepseek/deepseek-chat", "thursday", "DevOps"),
    ("watchtower", "Watchtower", "openrouter/deepseek/deepseek-chat", "saturday+thursday", "Updates Intelligence"),
    ("academy", "Academy", "openrouter/deepseek/deepseek-chat", "pmo", "Knowledge & Training"),
    ("bi", "BI", "emergent-claude/claude-sonnet-4-5", "friday+saturday", "Business Intelligence"),
    
    # OPERATIONS
    ("monday", "Monday", "emergent-claude/claude-sonnet-4-5", "wednesday", "Chief Revenue Officer"),
    ("tuesday", "Tuesday", "openrouter/deepseek/deepseek-chat", "wednesday", "Chief Marketing Officer"),
    ("thursday", "Thursday", "openrouter/deepseek/deepseek-chat", "wednesday", "Chief Technology Officer"),
    ("friday", "Friday", "emergent-claude/claude-sonnet-4-5", "wednesday", "Chief Financial Officer"),
    ("taxops", "Tax Ops", "emergent-claude/claude-sonnet-4-5", "friday", "Tax Operations"),
    
    # CUSTOMER & PEOPLE
    ("success", "Success", "openrouter/deepseek/deepseek-chat", "monday", "Customer Success"),
    ("people", "People", "emergent-claude/claude-sonnet-4-5", "wednesday", "HR / Contractors"),
    ("legal", "Legal", "emergent-claude/claude-opus-4-5", "sentinel+wednesday+matt", "Contracts & Risk"),
]

def load_config():
    with open(CLAWDBOT_CONFIG, 'r') as f:
        return json.load(f)

def save_config(config):
    with open(CLAWDBOT_CONFIG, 'w') as f:
        json.dump(config, f, indent=2)

def build_valid_agent_config(agent_id, model, workspace):
    """Build agent config with ONLY valid Clawdbot fields"""
    return {
        "id": agent_id,
        "workspace": workspace,
        "model": model,
        "subagents": {
            "allowAgents": ["*"]
        }
    }

def save_metadata(agents_data):
    """Save extended metadata separately for Mission Control"""
    metadata = {}
    for agent_id, name, model, reports_to, role in agents_data:
        metadata[agent_id] = {
            "name": name,
            "model": model,
            "reportsTo": reports_to,
            "role": role,
            "workspace": os.path.join(WORKSPACES_BASE, agent_id)
        }
    
    with open(AGENT_METADATA_FILE, 'w') as f:
        json.dump(metadata, f, indent=2)
    
    return metadata

def main():
    print("=" * 60)
    print("Weekly AI Agent Builder - Fixed")
    print("=" * 60)
    
    # Load current config
    config = load_config()
    
    # Remove invalid agents (the ones we added with bad fields)
    valid_agent_ids = {"main", "research", "quick-tasks"}
    original_agents = [a for a in config.get("agents", {}).get("list", []) if a["id"] in valid_agent_ids]
    
    print(f"✓ Kept {len(original_agents)} original agents")
    
    # Get existing agent IDs
    existing_ids = {a["id"] for a in original_agents}
    
    # Build new agents with valid schema
    new_agents = []
    for agent_id, name, model, reports_to, role in AGENTS:
        if agent_id not in existing_ids:
            workspace = os.path.join(WORKSPACES_BASE, agent_id)
            agent_config = build_valid_agent_config(agent_id, model, workspace)
            new_agents.append(agent_config)
            print(f"✓ Created agent: {name} ({agent_id})")
    
    # Update config
    config["agents"]["list"] = original_agents + new_agents
    
    # Remove invalid defaults keys if present
    if "archiveAfterMinutes" in config["agents"]["defaults"].get("subagents", {}):
        del config["agents"]["defaults"]["subagents"]["archiveAfterMinutes"]
    
    # Save updated config
    save_config(config)
    print(f"✓ Saved config with {len(config['agents']['list'])} agents")
    
    # Save metadata separately
    metadata = save_metadata(AGENTS)
    print(f"✓ Saved metadata to {AGENT_METADATA_FILE}")
    
    # Summary
    print("\n" + "=" * 60)
    print("AGENT LIST")
    print("=" * 60)
    for agent in config["agents"]["list"]:
        marker = "★" if agent.get("default") else "●"
        print(f"  {marker} {agent['id']:12} → {agent.get('model', 'default')}")
    
    print("\n✓ Agent infrastructure ready!")
    print("✓ Metadata stored for Mission Control")

if __name__ == "__main__":
    main()
