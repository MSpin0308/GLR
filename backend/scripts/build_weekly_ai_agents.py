#!/usr/bin/env python3
"""
Weekly AI Agent Builder
Creates 18 new agents for the Weekly AI holding company structure
"""

import json
import os
from pathlib import Path

# Configuration
CLAWDBOT_CONFIG = os.path.expanduser("~/.clawdbot/clawdbot.json")
WORKSPACES_BASE = "/root/weekly-ai"

# Agent definitions based on the Weekly AI prompt
# Format: (id, name, model, reports_to, role_summary)
AGENTS = [
    # EXECUTIVE CORE
    ("saturday", "Saturday", "emergent-claude/claude-sonnet-4-5", "wednesday", "Chief Strategy Officer - Market selection, competitive intelligence, strategic arcs"),
    ("sunday", "Sunday", "emergent-claude/claude-sonnet-4-5", "wednesday", "Chief R&D Officer - New ideas, experiments, MVPs, validation"),
    
    # CONTROL TOWER
    ("pmo", "PMO", "emergent-claude/claude-sonnet-4-5", "wednesday", "Chief of Staff - Master task board, priorities, execution cadence"),
    ("control", "Control", "emergent-claude/claude-sonnet-4-5", "wednesday", "Mission Control Architect - Dashboard design, control plane UX"),
    ("sentinel", "Sentinel", "emergent-claude/claude-opus-4-5", "wednesday+matt", "Security & Compliance - Data security, access control, veto authority"),
    ("reliability", "Reliability", "emergent-claude/claude-sonnet-4-5", "thursday+sentinel", "QA / Release Gate - Definition of Done, testing, release gates"),
    ("keeper", "Keeper", "openrouter/deepseek/deepseek-chat", "thursday", "DevOps - Infrastructure health, backups, recovery, rollbacks"),
    ("watchtower", "Watchtower", "openrouter/deepseek/deepseek-chat", "saturday+thursday", "Updates Intelligence - Model updates, platform changes, vendor tracking"),
    ("academy", "Academy", "openrouter/deepseek/deepseek-chat", "pmo", "Knowledge & Training - SOPs, playbooks, prompt standards, onboarding"),
    ("bi", "BI", "emergent-claude/claude-sonnet-4-5", "friday+saturday", "Business Intelligence - KPIs, dashboards, forecasting, scorecards"),
    
    # OPERATIONS (REVENUE ENGINE)
    ("monday", "Monday", "emergent-claude/claude-sonnet-4-5", "wednesday", "Chief Revenue Officer - Lead gen, closing, pipeline, pricing"),
    ("tuesday", "Tuesday", "openrouter/deepseek/deepseek-chat", "wednesday", "Chief Marketing Officer - Brand, content, social, demand gen"),
    ("thursday", "Thursday", "openrouter/deepseek/deepseek-chat", "wednesday", "Chief Technology Officer - Product dev, automation, integrations"),
    ("friday", "Friday", "emergent-claude/claude-sonnet-4-5", "wednesday", "Chief Financial Officer - Budgets, projections, cashflow, runway"),
    ("taxops", "Tax Ops", "emergent-claude/claude-sonnet-4-5", "friday", "Tax Operations - Expense categorization, deduction tracking, CPA prep"),
    
    # CUSTOMER & PEOPLE
    ("success", "Success", "openrouter/deepseek/deepseek-chat", "monday", "Customer Success - Onboarding, retention, support, expansion"),
    ("people", "People", "emergent-claude/claude-sonnet-4-5", "wednesday", "HR / Contractors - Hiring, contractor SOPs, performance, training"),
    ("legal", "Legal", "emergent-claude/claude-opus-4-5", "sentinel+wednesday+matt", "Contracts & Risk - Contract templates, redline checklists, risk flags"),
]

# Additional OpenRouter models to add
NEW_MODELS = [
    {
        "id": "deepseek/deepseek-r1",
        "name": "DeepSeek R1 (Reasoning)",
        "reasoning": True,
        "input": ["text"],
        "cost": {"input": 0.00055, "output": 0.00219, "cacheRead": 0, "cacheWrite": 0},
        "contextWindow": 64000,
        "maxTokens": 8192
    },
    {
        "id": "anthropic/claude-haiku-4-5",
        "name": "Claude Haiku 4.5",
        "reasoning": False,
        "input": ["text"],
        "cost": {"input": 0.0008, "output": 0.004, "cacheRead": 0, "cacheWrite": 0},
        "contextWindow": 200000,
        "maxTokens": 8192
    },
    {
        "id": "glm/glm-4.7",
        "name": "GLM 4.7",
        "reasoning": False,
        "input": ["text"],
        "cost": {"input": 0.0001, "output": 0.0002, "cacheRead": 0, "cacheWrite": 0},
        "contextWindow": 128000,
        "maxTokens": 8192
    }
]

def load_config():
    """Load current Clawdbot config"""
    with open(CLAWDBOT_CONFIG, 'r') as f:
        return json.load(f)

def save_config(config):
    """Save Clawdbot config"""
    with open(CLAWDBOT_CONFIG, 'w') as f:
        json.dump(config, f, indent=2)

def create_workspace(agent_id, agent_name, role_summary):
    """Create workspace directory with placeholder files"""
    workspace = os.path.join(WORKSPACES_BASE, agent_id)
    os.makedirs(workspace, exist_ok=True)
    
    # Create placeholder files that Wednesday will configure
    files = {
        "SOUL.md": f"# {agent_name} - Soul\n\n<!-- Wednesday will configure personality -->\n\nAgent ID: {agent_id}\nRole: {role_summary}\n",
        "AGENTS.md": f"# {agent_name} - Agent Rules\n\n<!-- Wednesday will configure role, rules, Company OS framework -->\n\n## Role\n{role_summary}\n\n## Rules\n- Follow global non-negotiable rules\n- Use standard handoff format\n- Report to designated supervisor\n",
        "IDENTITY.md": f"# {agent_name}\n\n<!-- Wednesday will configure name, emoji, bio -->\n\n**Name:** {agent_name}\n**ID:** {agent_id}\n**Bio:** TBD\n",
        "HEARTBEAT.md": f"# {agent_name} - Heartbeat Tasks\n\n<!-- Wednesday will configure autonomous tasks -->\n\n## Scheduled Tasks\n- None configured yet\n\n## On-Demand Tasks\n- Respond to handoffs\n- Report status when asked\n",
        "README.md": f"# {agent_name} Workspace\n\nThis is the workspace for **{agent_name}** ({agent_id}).\n\n## Role\n{role_summary}\n\n## Files\n- `SOUL.md` - Personality configuration\n- `AGENTS.md` - Role and rules\n- `IDENTITY.md` - Name, emoji, bio\n- `HEARTBEAT.md` - Autonomous tasks\n"
    }
    
    for filename, content in files.items():
        filepath = os.path.join(workspace, filename)
        if not os.path.exists(filepath):  # Don't overwrite existing files
            with open(filepath, 'w') as f:
                f.write(content)
    
    return workspace

def build_agent_config(agent_id, agent_name, model, reports_to, role_summary):
    """Build agent configuration"""
    workspace = create_workspace(agent_id, agent_name, role_summary)
    
    return {
        "id": agent_id,
        "name": agent_name,
        "workspace": workspace,
        "model": model,
        "reportsTo": reports_to,
        "role": role_summary,
        "subagents": {
            "maxConcurrent": 5,
            "allowAgents": ["*"],
            "archiveAfterMinutes": 60
        }
    }

def main():
    print("=" * 60)
    print("Weekly AI Agent Builder")
    print("=" * 60)
    
    # Create base workspace directory
    os.makedirs(WORKSPACES_BASE, exist_ok=True)
    print(f"\n✓ Created base workspace: {WORKSPACES_BASE}")
    
    # Load current config
    config = load_config()
    print("✓ Loaded current Clawdbot config")
    
    # Add new OpenRouter models if not present
    openrouter_models = config.get("models", {}).get("providers", {}).get("openrouter", {}).get("models", [])
    existing_model_ids = {m["id"] for m in openrouter_models}
    
    for new_model in NEW_MODELS:
        if new_model["id"] not in existing_model_ids:
            openrouter_models.append(new_model)
            print(f"✓ Added model: openrouter/{new_model['id']}")
    
    config["models"]["providers"]["openrouter"]["models"] = openrouter_models
    
    # Get existing agent IDs
    existing_agents = {a["id"] for a in config.get("agents", {}).get("list", [])}
    
    # Build new agents
    new_agents = []
    for agent_id, name, model, reports_to, role in AGENTS:
        if agent_id not in existing_agents:
            agent_config = build_agent_config(agent_id, name, model, reports_to, role)
            new_agents.append(agent_config)
            print(f"✓ Created agent: {name} ({agent_id}) → {model}")
        else:
            print(f"⊘ Skipped existing agent: {agent_id}")
    
    # Add new agents to config
    if new_agents:
        config["agents"]["list"].extend(new_agents)
        print(f"\n✓ Added {len(new_agents)} new agents to config")
    
    # Update defaults for sub-agent spawning
    config["agents"]["defaults"]["subagents"] = {
        "maxConcurrent": 8,
        "archiveAfterMinutes": 60
    }
    
    # Save updated config
    save_config(config)
    print("✓ Saved updated Clawdbot config")
    
    # Summary
    print("\n" + "=" * 60)
    print("SUMMARY")
    print("=" * 60)
    print(f"Total agents now: {len(config['agents']['list'])}")
    print(f"New agents added: {len(new_agents)}")
    print(f"Workspaces created in: {WORKSPACES_BASE}")
    print("\nAgent List:")
    for agent in config["agents"]["list"]:
        marker = "★" if agent.get("default") else "●"
        print(f"  {marker} {agent['id']:12} → {agent.get('model', 'default')}")
    
    print("\n" + "=" * 60)
    print("NEXT STEPS FOR WEDNESDAY")
    print("=" * 60)
    print("1. Configure SOUL.md for each agent (personality)")
    print("2. Configure AGENTS.md for each agent (role, rules)")
    print("3. Configure IDENTITY.md for each agent (name, emoji, bio)")
    print("4. Configure HEARTBEAT.md for each agent (autonomous tasks)")
    print(f"\nWorkspace locations: {WORKSPACES_BASE}/<agent_id>/")
    print("\n✓ Agent infrastructure ready!")

if __name__ == "__main__":
    main()
