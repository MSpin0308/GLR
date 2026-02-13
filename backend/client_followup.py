"""New Client Follow-Up Automation — Automated email sequences for new signups
that haven't submitted cases yet."""

import os
import json
import logging
from datetime import datetime, timezone, timedelta
from typing import Optional
from fastapi import APIRouter
from pydantic import BaseModel

logger = logging.getLogger(__name__)

client_followup = APIRouter(prefix="/api/glrs/client-followup")

FOLLOWUP_LOG_FILE = os.path.expanduser("~/.clawdbot/client_followup_log.json")

# Automated follow-up timeline
FOLLOWUP_SEQUENCE = [
    {
        "day": 0,
        "trigger": "account_created",
        "email_id": "welcome",
        "subject": "Welcome to Great Lakes Recovery Services",
        "template": "welcome"
    },
    {
        "day": 3,
        "trigger": "no_cases_submitted",
        "email_id": "getting_started",
        "subject": "Getting Started — Submit Your First Case",
        "template": "getting_started"
    },
    {
        "day": 7,
        "trigger": "no_cases_submitted",
        "email_id": "need_help",
        "subject": "Need Help Getting Started? We're Here for You",
        "template": "need_help"
    },
    {
        "day": 14,
        "trigger": "no_cases_submitted",
        "email_id": "still_waiting",
        "subject": "Your Account is Ready When You Are",
        "template": "still_waiting"
    },
    {
        "day": 30,
        "trigger": "no_cases_submitted",
        "email_id": "archive_notice",
        "subject": "We'll Keep Your Account Ready",
        "template": "archive_notice",
        "action": "archive"
    },
]

# From-leads sequence (they already know about their case)
LEADS_FOLLOWUP_SEQUENCE = [
    {
        "day": 0,
        "trigger": "account_created_from_lead",
        "email_id": "lead_welcome",
        "subject": "Welcome Back — Submit Your Case Details",
        "template": "lead_welcome"
    },
    {
        "day": 2,
        "trigger": "no_cases_submitted",
        "email_id": "lead_reminder",
        "subject": "Your Case Review is Waiting — Submit Your Details",
        "template": "lead_reminder"
    },
    {
        "day": 7,
        "trigger": "no_cases_submitted",
        "email_id": "lead_callback",
        "subject": "Would You Like Us to Call You?",
        "template": "lead_callback"
    },
    {
        "day": 14,
        "trigger": "no_cases_submitted",
        "email_id": "lead_archive",
        "subject": "We'll Keep Your Account Ready",
        "template": "lead_archive",
        "action": "archive"
    },
]


def _generate_email(template: str, client_name: str, from_lead: bool = False) -> dict:
    first_name = client_name.split()[0] if client_name else "there"

    templates = {
        "welcome": {
            "subject": "Welcome to Great Lakes Recovery Services",
            "body": f"""Hi {first_name},

Welcome to Great Lakes Recovery Services! Your account has been created and you're ready to get started.

Here's what to do next:

1. Log into your account
2. Click "Submit Case" to enter your judgment details
3. Our team will review your case and let you know if we can help

Submitting your case is free and there's no obligation. We only get paid when we successfully recover funds for you.

If you have any questions, just reply to this email.

Best regards,
Great Lakes Recovery Services"""
        },
        "getting_started": {
            "subject": "Getting Started — Submit Your First Case",
            "body": f"""Hi {first_name},

We noticed you created your account a few days ago but haven't submitted a case yet. 

Getting started is easy — just log in and click "Submit Case." You'll need:
- The debtor's name
- The court and case number (found on your judgment paperwork)
- The judgment amount

The whole process takes about 5 minutes. Once submitted, we'll review your case within 1-2 business days.

[LOG IN AND SUBMIT YOUR CASE]

Questions? Just reply to this email.

Best regards,
Great Lakes Recovery Services"""
        },
        "need_help": {
            "subject": "Need Help Getting Started? We're Here for You",
            "body": f"""Hi {first_name},

We wanted to check in — we noticed you haven't submitted a case yet and wanted to make sure everything is going smoothly.

If you're having trouble with the submission process, or if you'd like to discuss your case before submitting, we're happy to help.

Would you like us to give you a call? Just reply to this email with a good time to reach you and we'll be in touch.

[LOG IN TO YOUR ACCOUNT]

Best regards,
Great Lakes Recovery Services"""
        },
        "still_waiting": {
            "subject": "Your Account is Ready When You Are",
            "body": f"""Hi {first_name},

Just a quick note — your account with Great Lakes Recovery Services is still active and ready for you to submit your case whenever you're ready.

If your situation has changed or you've resolved the matter another way, no worries at all. But if you still have an outstanding judgment you'd like help collecting on, we're here.

[LOG IN AND SUBMIT YOUR CASE]

Best regards,
Great Lakes Recovery Services"""
        },
        "archive_notice": {
            "subject": "We'll Keep Your Account Ready",
            "body": f"""Hi {first_name},

It's been a month since you created your account, and we haven't received a case submission yet. 

We're going to move your account to inactive status for now, but don't worry — your account isn't deleted. You can log in and submit a case anytime in the future.

If you'd like to reactivate and get started, just log in or reply to this email.

We hope to help you collect what you're owed when the time is right.

Best regards,
Great Lakes Recovery Services"""
        },
        "lead_welcome": {
            "subject": "Welcome Back — Submit Your Case Details",
            "body": f"""Hi {first_name},

Thank you for creating your account with Great Lakes Recovery Services!

We've already reviewed your initial submission and believe your case has potential. The next step is to submit your full case details through your account so we can conduct our thorough review.

You'll need:
- Your judgment document (PDF or photo)
- The court case number
- Debtor information (everything you know)

[LOG IN AND SUBMIT YOUR CASE]

The sooner you submit, the sooner we can determine if we can take on your case and begin the recovery process.

Best regards,
Great Lakes Recovery Services"""
        },
        "lead_reminder": {
            "subject": "Your Case Review is Waiting — Submit Your Details",
            "body": f"""Hi {first_name},

Just a reminder — we reviewed your initial submission and are ready to take a closer look at your case. We just need you to submit the full details through your account.

It only takes a few minutes and there's no cost or obligation.

[LOG IN AND SUBMIT YOUR CASE]

Best regards,
Great Lakes Recovery Services"""
        },
        "lead_callback": {
            "subject": "Would You Like Us to Call You?",
            "body": f"""Hi {first_name},

We noticed you haven't completed your case submission yet. If you're unsure about anything or would prefer to discuss your case over the phone first, we're happy to give you a call.

Just reply with a good time to reach you, or call us directly.

Your account is ready whenever you are.

Best regards,
Great Lakes Recovery Services"""
        },
        "lead_archive": {
            "subject": "We'll Keep Your Account Ready",
            "body": f"""Hi {first_name},

We haven't received your case submission yet, so we're moving your account to inactive status for now.

Your account isn't deleted — you can log in and submit your case anytime. If your situation changes or you need help in the future, we're here.

Best regards,
Great Lakes Recovery Services"""
        },
    }

    t = templates.get(template, templates["welcome"])
    return {"subject": t["subject"], "body": t["body"]}


def _load_followup_log():
    if not os.path.exists(FOLLOWUP_LOG_FILE):
        return []
    with open(FOLLOWUP_LOG_FILE, 'r') as f:
        return json.load(f)


def _save_followup_log(log):
    os.makedirs(os.path.dirname(FOLLOWUP_LOG_FILE), exist_ok=True)
    with open(FOLLOWUP_LOG_FILE, 'w') as f:
        json.dump(log[-500:], f, indent=2)


class ClientFollowupStatus(BaseModel):
    client_id: str
    client_name: str
    email: str
    account_created_at: str
    from_lead: bool = False
    has_submitted_cases: bool = False
    last_login: Optional[str] = None


@client_followup.post("/check")
async def check_client_followup(client: ClientFollowupStatus):
    """Check what follow-up action is needed for a client and generate the email."""
    log = _load_followup_log()
    now = datetime.now(timezone.utc)

    # Parse account creation date
    try:
        created = datetime.fromisoformat(client.account_created_at.replace("Z", "+00:00"))
    except:
        created = now

    days_since_signup = (now - created).days

    # If they've submitted cases, no follow-up needed
    if client.has_submitted_cases:
        return {"action": "none", "reason": "Client has submitted cases — no follow-up needed"}

    # Check what emails have already been sent
    sent_emails = [e["email_id"] for e in log if e.get("client_id") == client.client_id]

    # Pick the right sequence
    sequence = LEADS_FOLLOWUP_SEQUENCE if client.from_lead else FOLLOWUP_SEQUENCE

    # Find the next email to send
    next_email = None
    for step in sequence:
        if step["email_id"] not in sent_emails and days_since_signup >= step["day"]:
            next_email = step
            break

    if not next_email:
        return {"action": "none", "reason": "All follow-ups sent or not yet due"}

    # Generate the email
    email = _generate_email(next_email["template"], client.client_name, client.from_lead)

    # Log it
    log_entry = {
        "client_id": client.client_id,
        "client_name": client.client_name,
        "email_id": next_email["email_id"],
        "email_subject": email["subject"],
        "days_since_signup": days_since_signup,
        "sent_at": now.isoformat(),
        "action": next_email.get("action"),
    }
    log.append(log_entry)
    _save_followup_log(log)

    return {
        "action": "send_email",
        "email_id": next_email["email_id"],
        "day_trigger": next_email["day"],
        "days_since_signup": days_since_signup,
        "email": email,
        "archive_action": next_email.get("action") == "archive",
        "log_entry": log_entry,
    }


@client_followup.get("/log")
async def get_followup_log(client_id: Optional[str] = None):
    """Get the follow-up email log"""
    log = _load_followup_log()
    if client_id:
        log = [e for e in log if e.get("client_id") == client_id]
    return {"log": log, "total": len(log)}


@client_followup.get("/sequence")
async def get_followup_sequences():
    """Get the follow-up email sequences"""
    return {
        "direct_signup": [{"day": s["day"], "email_id": s["email_id"], "subject": s["subject"]} for s in FOLLOWUP_SEQUENCE],
        "from_lead": [{"day": s["day"], "email_id": s["email_id"], "subject": s["subject"]} for s in LEADS_FOLLOWUP_SEQUENCE],
    }


@client_followup.post("/batch-check")
async def batch_check_followups(clients: list):
    """Check follow-ups for multiple clients at once (daily cron job)"""
    results = {"emails_to_send": [], "archives": [], "no_action": 0}

    for client_data in clients:
        client = ClientFollowupStatus(**client_data)
        check = await check_client_followup(client)

        if check["action"] == "send_email":
            results["emails_to_send"].append({
                "client_id": client.client_id,
                "client_name": client.client_name,
                "email": client.email,
                "email_content": check["email"],
                "archive": check.get("archive_action", False),
            })
            if check.get("archive_action"):
                results["archives"].append(client.client_id)
        else:
            results["no_action"] += 1

    return {
        **results,
        "total_checked": len(clients),
        "emails_pending": len(results["emails_to_send"]),
        "archives_pending": len(results["archives"]),
    }


# ============================================================
# PARTNER APPLICATION FOLLOW-UP
# ============================================================

PARTNER_FOLLOWUP_SEQUENCE = [
    {"hours": 0, "email_id": "partner_received",
     "subject": "We've Received Your Partner Application — Great Lakes Recovery Services",
     "template": "partner_received"},
    {"hours": 48, "email_id": "partner_review",
     "subject": "Your Partner Application is Under Review",
     "template": "partner_review"},
    {"days": 7, "email_id": "partner_followup",
     "subject": "Following Up on Your Partner Application",
     "template": "partner_followup"},
]


def _partner_email(template: str, name: str) -> dict:
    first = name.split()[0] if name else "there"
    templates = {
        "partner_received": {
            "subject": "We've Received Your Partner Application",
            "body": f"""Hi {first},

Thank you for applying to the Great Lakes Recovery Services Partner Program.

We've received your application and our team will review it within 1-2 business days. We'll reach out to schedule a brief call to discuss the partnership details and answer any questions.

In the meantime, if you have any urgent questions, feel free to reply to this email.

Best regards,
Great Lakes Recovery Services — Partner Program"""
        },
        "partner_review": {
            "subject": "Your Partner Application is Under Review",
            "body": f"""Hi {first},

Just a quick update — your partner application is currently being reviewed by our team. We want to make sure we set up the right partnership structure for your needs.

One of our team members will be reaching out shortly to discuss:
- Your preferred partnership type (client partner, referral, or both)
- Commission structure options
- Volume expectations and onboarding timeline

We look forward to speaking with you soon.

Best regards,
Great Lakes Recovery Services"""
        },
        "partner_followup": {
            "subject": "Following Up on Your Partner Application",
            "body": f"""Hi {first},

We wanted to follow up on your partner application submitted last week. We've been reviewing your information and would love to connect.

Would you be available for a brief 15-minute call this week? Just reply with a few times that work for you, or call us directly.

If you're no longer interested, no worries at all — just let us know.

Best regards,
Great Lakes Recovery Services"""
        },
    }
    return templates.get(template, {"subject": "Update", "body": "We'll be in touch."})


@client_followup.post("/partner-check")
async def check_partner_followup(partner_id: str, partner_name: str, email: str,
                                  applied_at: str, status: str = "pending"):
    """Check what follow-up is needed for a partner application"""
    if status != "pending":
        return {"action": "none", "reason": f"Application status is {status} — no follow-up needed"}

    log = _load_followup_log()
    now = datetime.now(timezone.utc)

    try:
        applied = datetime.fromisoformat(applied_at.replace("Z", "+00:00"))
    except:
        applied = now

    hours_since = (now - applied).total_seconds() / 3600
    sent = [e["email_id"] for e in log if e.get("client_id") == partner_id]

    for step in PARTNER_FOLLOWUP_SEQUENCE:
        trigger_hours = step.get("hours", step.get("days", 0) * 24)
        if step["email_id"] not in sent and hours_since >= trigger_hours:
            email_content = _partner_email(step["template"], partner_name)
            log.append({
                "client_id": partner_id,
                "client_name": partner_name,
                "email_id": step["email_id"],
                "email_subject": email_content["subject"],
                "sent_at": now.isoformat(),
                "type": "partner",
            })
            _save_followup_log(log)
            return {
                "action": "send_email",
                "email_id": step["email_id"],
                "email": email_content,
                "hours_since_application": round(hours_since, 1),
            }

    return {"action": "none", "reason": "All partner follow-ups sent or not yet due"}
