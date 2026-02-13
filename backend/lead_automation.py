"""Lead Intake Automation — Auto-scoring, auto-qualification, follow-up emails,
and integration with the case workflow pipeline."""

import os
import json
import asyncio
import logging
from datetime import datetime, timezone, timedelta
from typing import Optional
from fastapi import APIRouter
from pydantic import BaseModel

logger = logging.getLogger(__name__)

lead_automation = APIRouter(prefix="/api/glrs/leads")

CLAWDBOT_WRAPPER = "/root/run_clawdbot.sh"

# ============================================================
# AUTO-SCORING RULES
# ============================================================

SCORE_RULES = {
    # State validation (must be in our 5 states)
    "valid_state": {"points": 15, "states": ["MI", "IN", "IL", "WI", "MN"]},

    # Judgment amount thresholds
    "amount_above_1000": {"points": 10},
    "amount_above_5000": {"points": 10},
    "amount_above_10000": {"points": 5, "flag": "high_value"},

    # Case number provided (enables verification)
    "case_number_provided": {"points": 15},

    # Screening answers
    "knows_address": {"points": 10},
    "knows_employer": {"points": 15},
    "no_bankruptcy": {"points": 10},
    "no_previous_collection": {"points": 5},

    # Contact quality
    "has_phone": {"points": 3},
    "has_email": {"points": 2},
}

# Thresholds
THRESHOLD_AUTO_QUALIFY = 75
THRESHOLD_REVIEW = 50
THRESHOLD_AUTO_REJECT = 25


def calculate_lead_score(lead: dict) -> dict:
    """Calculate lead score from submission data. Returns score + breakdown."""
    score = 0
    breakdown = []
    flags = []

    # State check
    state = (lead.get("state") or "").upper()
    if state in SCORE_RULES["valid_state"]["states"]:
        score += SCORE_RULES["valid_state"]["points"]
        breakdown.append({"rule": "Valid state", "points": 15, "value": state})
    else:
        breakdown.append({"rule": "Invalid state", "points": 0, "value": state})
        flags.append("invalid_state")

    # Amount check
    try:
        amount = float(str(lead.get("judgment_amount", "0")).replace(",", "").replace("$", ""))
    except:
        amount = 0

    if amount >= 1000:
        score += 10
        breakdown.append({"rule": "Amount > $1,000", "points": 10, "value": f"${amount:,.0f}"})
    else:
        breakdown.append({"rule": "Amount below minimum", "points": 0, "value": f"${amount:,.0f}"})
        flags.append("below_minimum")

    if amount >= 5000:
        score += 10
        breakdown.append({"rule": "Amount > $5,000", "points": 10})
    if amount >= 10000:
        score += 5
        breakdown.append({"rule": "High value (> $10K)", "points": 5})
        flags.append("high_value_recommend_call")

    # Case number
    case_num = lead.get("court_case_number") or lead.get("case_number") or ""
    if case_num.strip():
        score += 15
        breakdown.append({"rule": "Court case number provided", "points": 15})
    else:
        breakdown.append({"rule": "No case number", "points": 0})

    # Screening answers
    if lead.get("knows_debtor_address") == "yes":
        score += 10
        breakdown.append({"rule": "Knows debtor address", "points": 10})
    if lead.get("knows_debtor_employer") == "yes":
        score += 15
        breakdown.append({"rule": "Knows employer", "points": 15})
    if lead.get("debtor_bankruptcy_status") == "no":
        score += 10
        breakdown.append({"rule": "No bankruptcy", "points": 10})
    elif lead.get("debtor_bankruptcy_status") == "yes":
        flags.append("bankruptcy_flagged")
        breakdown.append({"rule": "BANKRUPTCY flagged", "points": 0})

    # Contact info
    if lead.get("phone"):
        score += 3
    if lead.get("email"):
        score += 2

    # Cap at 100
    score = min(score, 100)

    # Determine recommendation
    if "invalid_state" in flags:
        recommendation = "reject"
        reason = "Outside our service area"
    elif "bankruptcy_flagged" in flags:
        recommendation = "review"
        reason = "Bankruptcy flagged — needs manual review"
    elif score >= THRESHOLD_AUTO_QUALIFY:
        recommendation = "auto_qualify"
        reason = "Meets all criteria — auto-qualify recommended"
    elif score >= THRESHOLD_REVIEW:
        recommendation = "review"
        reason = "Needs manual review — some criteria not met"
    else:
        recommendation = "reject"
        reason = f"Score too low ({score}/100) — below minimum threshold"

    return {
        "score": score,
        "recommendation": recommendation,
        "reason": reason,
        "breakdown": breakdown,
        "flags": flags,
        "thresholds": {
            "auto_qualify": THRESHOLD_AUTO_QUALIFY,
            "review": THRESHOLD_REVIEW,
            "reject": THRESHOLD_AUTO_REJECT,
        }
    }


# ============================================================
# API ENDPOINTS
# ============================================================

@lead_automation.post("/auto-score")
async def auto_score_lead(lead: dict):
    """Score a lead and return recommendation"""
    return calculate_lead_score(lead)


@lead_automation.post("/auto-process")
async def auto_process_lead(lead_id: str, lead_data: dict):
    """Full auto-processing: score → verify → qualify/reject → generate follow-up"""

    result = {
        "lead_id": lead_id,
        "processed_at": datetime.now(timezone.utc).isoformat(),
        "steps": []
    }

    # Step 1: Score
    scoring = calculate_lead_score(lead_data)
    result["score"] = scoring["score"]
    result["recommendation"] = scoring["recommendation"]
    result["flags"] = scoring["flags"]
    result["steps"].append({"step": "scoring", "result": scoring["recommendation"], "score": scoring["score"]})

    # Step 2: Court verification (if case number provided)
    court_case = lead_data.get("court_case_number") or ""
    state = (lead_data.get("state") or "").upper()
    county = lead_data.get("county") or ""

    if court_case.strip() and state:
        try:
            import httpx
            verify_resp = await asyncio.wait_for(
                asyncio.get_event_loop().run_in_executor(None, lambda: 
                    __import__('httpx').post(
                        "http://localhost:8001/api/tools/court/lookup",
                        json={"state": state, "county": county, "case_number": court_case, "requesting_agent": "research"},
                        timeout=15
                    )
                ), timeout=20
            )
            if verify_resp.status_code == 200:
                court_data = verify_resp.json()
                result["court_verification"] = {
                    "status": court_data.get("status"),
                    "court_system": court_data.get("court_system"),
                    "lookup_url": court_data.get("lookup_url"),
                }
                result["steps"].append({"step": "court_verification", "result": court_data.get("status")})

                # Boost score if verified
                if court_data.get("status") == "found":
                    result["score"] = min(result["score"] + 10, 100)
                    result["steps"].append({"step": "score_boost", "reason": "Court record verified", "new_score": result["score"]})
        except:
            result["steps"].append({"step": "court_verification", "result": "skipped"})

    # Step 3: Determine action
    action = "none"
    email_type = None

    if result["recommendation"] == "auto_qualify":
        action = "auto_qualify_and_invite"
        email_type = "qualification_invite"
    elif result["recommendation"] == "review":
        action = "flag_for_review"
        if "high_value_recommend_call" in result.get("flags", []):
            action = "flag_for_call"
            email_type = "high_value_acknowledgment"
        else:
            email_type = "review_acknowledgment"
    elif result["recommendation"] == "reject":
        action = "auto_reject"
        email_type = "rejection_notice"

    result["action"] = action
    result["email_type"] = email_type
    result["steps"].append({"step": "action_determined", "action": action, "email": email_type})

    # Step 4: Generate follow-up email content
    if email_type:
        email = generate_follow_up_email(email_type, lead_data, scoring)
        result["email_content"] = email

    return result


def generate_follow_up_email(email_type: str, lead: dict, scoring: dict) -> dict:
    """Generate the appropriate follow-up email based on lead status"""
    name = lead.get("full_name", "there")
    first_name = name.split()[0] if name else "there"

    templates = {
        "qualification_invite": {
            "subject": "Next Steps — Your Judgment Recovery Case Submission",
            "body": f"""Hi {first_name},

Thank you for submitting your case information to Great Lakes Recovery Services.

Based on your initial submission, we believe your case may be a strong candidate for our judgment recovery services. To move forward, we invite you to create your free account and submit your full case details for our review:

[CREATE YOUR ACCOUNT]

Once submitted, our team will conduct a thorough review of your case to determine if it meets our recovery criteria. This includes verifying the judgment, assessing the debtor's situation, and evaluating the likelihood of successful recovery.

Please note that while your initial submission looks promising, our formal case acceptance is subject to this detailed review. There is no cost or obligation to submit your case for review.

If you have any questions in the meantime, feel free to reply to this email.

Best regards,
Great Lakes Recovery Services"""
        },
        "high_value_acknowledgment": {
            "subject": "We'd Like to Discuss Your Case — Great Lakes Recovery Services",
            "body": f"""Hi {first_name},

Thank you for reaching out to Great Lakes Recovery Services about your judgment recovery.

Given the details of your case, we'd like to schedule a brief call to discuss your situation and determine the best path forward. One of our recovery specialists will be reaching out to you within 1 business day.

In the meantime, you're welcome to create your free account and begin submitting your case details for our review:

[CREATE YOUR ACCOUNT]

Please note that all cases go through our formal review process before acceptance. This call is to better understand your situation and answer any questions you may have about our services.

We look forward to speaking with you soon.

Best regards,
Great Lakes Recovery Services"""
        },
        "review_acknowledgment": {
            "subject": "We've Received Your Submission — Under Review",
            "body": f"""Hi {first_name},

Thank you for submitting your information to Great Lakes Recovery Services.

Our team is currently reviewing your submission to determine if your case falls within our recovery criteria. We typically complete our initial review within 1-2 business days and will reach out with next steps.

If your case meets our criteria, we'll invite you to create an account and submit your full case details for a more thorough evaluation.

If you have any questions, feel free to reply to this email.

Best regards,
Great Lakes Recovery Services"""
        },
        "rejection_notice": {
            "subject": "Update on Your Submission — Great Lakes Recovery Services",
            "body": f"""Hi {first_name},

Thank you for reaching out to Great Lakes Recovery Services.

After reviewing your submission, we've determined that we're unable to take on this particular case at this time. {scoring.get('reason', '')}

This doesn't necessarily mean your judgment is unrecoverable. We'd recommend consulting with a local attorney who specializes in judgment enforcement in your area.

If your situation changes, you're always welcome to resubmit.

Regards,
Great Lakes Recovery Services"""
        },
    }

    return templates.get(email_type, {"subject": "Thank you", "body": "We'll be in touch."})


@lead_automation.post("/bulk-process")
async def bulk_process_leads(lead_ids: list, leads_data: list):
    """Process multiple leads at once (overnight batch)"""
    results = []
    auto_qualified = 0
    needs_review = 0
    rejected = 0

    for lead_id, lead_data in zip(lead_ids, leads_data):
        scoring = calculate_lead_score(lead_data)
        results.append({
            "lead_id": lead_id,
            "name": lead_data.get("full_name", "Unknown"),
            "score": scoring["score"],
            "recommendation": scoring["recommendation"],
            "reason": scoring["reason"],
            "flags": scoring["flags"],
        })
        if scoring["recommendation"] == "auto_qualify":
            auto_qualified += 1
        elif scoring["recommendation"] == "review":
            needs_review += 1
        else:
            rejected += 1

    return {
        "processed": len(results),
        "auto_qualified": auto_qualified,
        "needs_review": needs_review,
        "rejected": rejected,
        "results": results,
    }


@lead_automation.get("/scoring-rules")
async def get_scoring_rules():
    """Get the current scoring rules and thresholds"""
    return {
        "rules": SCORE_RULES,
        "thresholds": {
            "auto_qualify": THRESHOLD_AUTO_QUALIFY,
            "review": THRESHOLD_REVIEW,
            "reject": THRESHOLD_AUTO_REJECT,
        },
        "description": "Score >= 75: auto-qualify, 50-74: manual review, < 50: auto-reject"
    }
