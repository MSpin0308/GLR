"""Archive Center Automation — Periodic re-checks, re-engagement emails,
and automated monitoring of archived cases for changed circumstances."""

import os
import json
import logging
from datetime import datetime, timezone, timedelta
from typing import Optional
from fastapi import APIRouter
from pydantic import BaseModel

logger = logging.getLogger(__name__)

archive_automation = APIRouter(prefix="/api/glrs/archive")

ARCHIVE_LOG_FILE = os.path.expanduser("~/.clawdbot/archive_log.json")
RECHECK_LOG_FILE = os.path.expanduser("~/.clawdbot/archive_rechecks.json")

# Archive categories
ARCHIVE_CATEGORIES = {
    "temporary": {
        "label": "Temporarily Archived",
        "description": "Will re-check periodically — may become viable",
        "recheck_days": 90,
        "reasons": ["bankruptcy_pending", "debtor_relocated", "client_inactive",
                     "insufficient_info", "debtor_out_of_state", "judgment_near_expiry"]
    },
    "permanent": {
        "label": "Permanently Archived",
        "description": "No further action — case closed",
        "recheck_days": None,
        "reasons": ["judgment_satisfied_elsewhere", "debtor_deceased_confirmed",
                     "judgment_expired_no_revival", "client_withdrew", "fraud_detected"]
    },
    "reactivation_candidate": {
        "label": "Re-activation Candidate",
        "description": "Flagged by automated re-check — circumstances may have changed",
        "recheck_days": 30,
        "reasons": ["bankruptcy_discharged", "debtor_new_address", "debtor_new_employment",
                     "debtor_new_property", "debtor_returned_to_state", "client_reengaged"]
    }
}

# Re-engagement email timeline for archived clients
CLIENT_REENGAGEMENT_SEQUENCE = [
    {"months": 6, "email_id": "still_here",
     "subject": "Your Account is Still Active — Great Lakes Recovery Services",
     "template": "still_here"},
    {"months": 9, "email_id": "anything_changed",
     "subject": "Has Your Situation Changed? We Can Help",
     "template": "anything_changed"},
    {"months": 12, "email_id": "final_archive",
     "subject": "Final Notice — Your Account Will Be Permanently Archived",
     "template": "final_archive"},
]

# Re-check triggers — what to look for per archive reason
RECHECK_ACTIONS = {
    "bankruptcy_pending": {
        "check": "pacer_recheck",
        "description": "Re-check PACER for bankruptcy discharge or dismissal",
        "agent": "research",
        "reactivate_if": "Bankruptcy discharged or dismissed"
    },
    "debtor_relocated": {
        "check": "address_search",
        "description": "Search for new debtor address in our 5 states",
        "agent": "research",
        "reactivate_if": "New address found in MI/IN/IL/WI/MN"
    },
    "debtor_out_of_state": {
        "check": "address_search",
        "description": "Check if debtor has moved to one of our service states",
        "agent": "research",
        "reactivate_if": "Debtor now in MI/IN/IL/WI/MN"
    },
    "client_inactive": {
        "check": "login_check",
        "description": "Check if client has logged in or responded to emails",
        "agent": "success",
        "reactivate_if": "Client logged in or responded"
    },
    "insufficient_info": {
        "check": "osint_refresh",
        "description": "Re-run OSINT to see if new public information is available",
        "agent": "research",
        "reactivate_if": "New employment, address, or asset data found"
    },
    "judgment_near_expiry": {
        "check": "renewal_eligibility",
        "description": "Check if judgment can still be renewed before expiration",
        "agent": "courtops",
        "reactivate_if": "Still within renewal window"
    },
}


def _load_log(filepath):
    if not os.path.exists(filepath):
        return []
    with open(filepath, 'r') as f:
        return json.load(f)


def _save_log(filepath, data):
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    with open(filepath, 'w') as f:
        json.dump(data[-500:], f, indent=2)


def _generate_reengagement_email(template: str, client_name: str) -> dict:
    first = client_name.split()[0] if client_name else "there"
    templates = {
        "still_here": {
            "subject": "Your Account is Still Active — Great Lakes Recovery Services",
            "body": f"""Hi {first},

It's been a while since we last heard from you, and we wanted to let you know your account with Great Lakes Recovery Services is still active.

If you have outstanding judgments you'd like help collecting on, we're ready to assist. Just log in to your account to submit a case or review your existing submissions.

[LOG IN TO YOUR ACCOUNT]

If you no longer need our services, no action is needed — your account will remain available.

Best regards,
Great Lakes Recovery Services"""
        },
        "anything_changed": {
            "subject": "Has Your Situation Changed? We Can Help",
            "body": f"""Hi {first},

We're reaching out because circumstances change — and a judgment that seemed uncollectable months ago may now have new opportunities for recovery.

Has anything changed with your case? New information about the debtor? A new judgment you'd like us to evaluate?

If so, log in and submit your updated information, or reply to this email and we'll follow up.

[LOG IN TO YOUR ACCOUNT]

Best regards,
Great Lakes Recovery Services"""
        },
        "final_archive": {
            "subject": "Final Notice — Your Account Will Be Permanently Archived",
            "body": f"""Hi {first},

This is a final notice that your account with Great Lakes Recovery Services will be permanently archived in 30 days due to extended inactivity.

This means we will no longer actively monitor your case or send periodic updates. However, you can always create a new account and resubmit if needed in the future.

If you'd like to keep your account active, simply log in within the next 30 days.

[LOG IN TO KEEP YOUR ACCOUNT ACTIVE]

Best regards,
Great Lakes Recovery Services"""
        },
    }
    return templates.get(template, {"subject": "Update", "body": "Please contact us."})


class ArchiveEntry(BaseModel):
    case_id: Optional[str] = None
    client_id: Optional[str] = None
    entity_type: str  # "case" or "client"
    archive_reason: str
    archive_category: str = "temporary"  # temporary, permanent
    notes: Optional[str] = None
    debtor_name: Optional[str] = None
    client_name: Optional[str] = None
    client_email: Optional[str] = None


@archive_automation.post("/archive")
async def archive_entity(entry: ArchiveEntry):
    """Archive a case or client with reason and category"""
    log = _load_log(ARCHIVE_LOG_FILE)
    record = {
        "id": f"arch_{int(datetime.now().timestamp() * 1000)}",
        **entry.model_dump(),
        "archived_at": datetime.now(timezone.utc).isoformat(),
        "last_recheck": None,
        "recheck_count": 0,
        "status": "archived",
        "reactivation_flags": [],
    }

    # Set next recheck date based on category
    cat_config = ARCHIVE_CATEGORIES.get(entry.archive_category, {})
    if cat_config.get("recheck_days"):
        record["next_recheck"] = (datetime.now(timezone.utc) + timedelta(days=cat_config["recheck_days"])).isoformat()
    else:
        record["next_recheck"] = None

    log.append(record)
    _save_log(ARCHIVE_LOG_FILE, log)

    return {"ok": True, "archive": record}


@archive_automation.get("/list")
async def list_archived(category: Optional[str] = None, entity_type: Optional[str] = None):
    """List archived entities by category"""
    log = _load_log(ARCHIVE_LOG_FILE)
    if category:
        log = [e for e in log if e.get("archive_category") == category]
    if entity_type:
        log = [e for e in log if e.get("entity_type") == entity_type]
    log.sort(key=lambda x: x.get("archived_at", ""), reverse=True)

    by_category = {}
    for entry in log:
        cat = entry.get("archive_category", "unknown")
        if cat not in by_category:
            by_category[cat] = []
        by_category[cat].append(entry)

    return {
        "archives": log,
        "by_category": {k: len(v) for k, v in by_category.items()},
        "total": len(log),
    }


@archive_automation.post("/batch-recheck")
async def batch_recheck_archives():
    """Run periodic re-checks on all temporarily archived items.
    Called by cron job (daily or weekly). Returns items that may be viable again."""
    log = _load_log(ARCHIVE_LOG_FILE)
    rechecks = _load_log(RECHECK_LOG_FILE)
    now = datetime.now(timezone.utc)

    results = {
        "checked": 0,
        "reactivation_candidates": [],
        "still_archived": 0,
        "emails_to_send": [],
    }

    for entry in log:
        if entry.get("status") != "archived":
            continue
        if entry.get("archive_category") == "permanent":
            continue

        # Check if recheck is due
        next_recheck = entry.get("next_recheck")
        if not next_recheck:
            continue

        try:
            recheck_dt = datetime.fromisoformat(next_recheck.replace("Z", "+00:00"))
        except:
            continue

        if now < recheck_dt:
            continue

        # Recheck is due
        results["checked"] += 1
        reason = entry.get("archive_reason", "")
        recheck_action = RECHECK_ACTIONS.get(reason, {})

        recheck_result = {
            "archive_id": entry.get("id"),
            "entity_type": entry.get("entity_type"),
            "case_id": entry.get("case_id"),
            "client_id": entry.get("client_id"),
            "debtor_name": entry.get("debtor_name"),
            "archive_reason": reason,
            "check_type": recheck_action.get("check", "manual"),
            "check_description": recheck_action.get("description", "Manual review needed"),
            "reactivate_if": recheck_action.get("reactivate_if", ""),
            "agent": recheck_action.get("agent", "pmo"),
            "checked_at": now.isoformat(),
            "recommendation": "recheck_needed",
        }

        results["reactivation_candidates"].append(recheck_result)

        # Log the recheck
        rechecks.append(recheck_result)

        # Update the archive entry — set next recheck
        cat_config = ARCHIVE_CATEGORIES.get(entry.get("archive_category", "temporary"), {})
        entry["last_recheck"] = now.isoformat()
        entry["recheck_count"] = entry.get("recheck_count", 0) + 1
        if cat_config.get("recheck_days"):
            entry["next_recheck"] = (now + timedelta(days=cat_config["recheck_days"])).isoformat()

        # Client re-engagement emails
        if entry.get("entity_type") == "client" and entry.get("client_email"):
            archived_at = entry.get("archived_at", "")
            try:
                arch_dt = datetime.fromisoformat(archived_at.replace("Z", "+00:00"))
                months_archived = (now - arch_dt).days // 30
            except:
                months_archived = 0

            sent_emails = entry.get("reengagement_sent", [])
            for seq in CLIENT_REENGAGEMENT_SEQUENCE:
                if months_archived >= seq["months"] and seq["email_id"] not in sent_emails:
                    email = _generate_reengagement_email(seq["template"], entry.get("client_name", ""))
                    results["emails_to_send"].append({
                        "client_id": entry.get("client_id"),
                        "client_name": entry.get("client_name"),
                        "email": entry.get("client_email"),
                        "email_content": email,
                        "months_archived": months_archived,
                    })
                    if "reengagement_sent" not in entry:
                        entry["reengagement_sent"] = []
                    entry["reengagement_sent"].append(seq["email_id"])
                    break  # One email per recheck cycle

    results["still_archived"] = len([e for e in log if e.get("status") == "archived"]) - len(results["reactivation_candidates"])

    _save_log(ARCHIVE_LOG_FILE, log)
    _save_log(RECHECK_LOG_FILE, rechecks)

    return results


@archive_automation.post("/reactivate/{archive_id}")
async def reactivate_archived(archive_id: str, reason: str = "", notes: str = ""):
    """Re-activate an archived case or client"""
    log = _load_log(ARCHIVE_LOG_FILE)
    for entry in log:
        if entry.get("id") == archive_id:
            entry["status"] = "reactivated"
            entry["reactivated_at"] = datetime.now(timezone.utc).isoformat()
            entry["reactivation_reason"] = reason
            entry["reactivation_notes"] = notes
            _save_log(ARCHIVE_LOG_FILE, log)
            return {"ok": True, "archive": entry}
    return {"error": "Archive entry not found"}


@archive_automation.get("/recheck-log")
async def get_recheck_log(limit: int = 50):
    """Get the re-check activity log"""
    log = _load_log(RECHECK_LOG_FILE)
    log.sort(key=lambda x: x.get("checked_at", ""), reverse=True)
    return {"rechecks": log[:limit], "total": len(log)}


@archive_automation.get("/categories")
async def get_archive_categories():
    """Get archive category definitions"""
    return {"categories": ARCHIVE_CATEGORIES, "recheck_actions": RECHECK_ACTIONS}
