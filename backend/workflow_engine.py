"""Enforcement Workflow Engine — Step-by-step guided enforcement with timelines,
form delivery, and deadline management. Each enforcement method has a defined
sequence of steps with waiting periods and guardrails."""

import os
import json
import logging
from datetime import datetime, timezone, timedelta
from typing import Optional, List
from fastapi import APIRouter
from pydantic import BaseModel
from enforcement_registry import get_method

logger = logging.getLogger(__name__)

workflow_engine = APIRouter(prefix="/api/glrs/workflow")

WORKFLOWS_DIR = "/root/clawd/vault-data/workflows"
SOPS_DIR = "/root/clawd/vault-data/sops"
os.makedirs(WORKFLOWS_DIR, exist_ok=True)
os.makedirs(SOPS_DIR, exist_ok=True)

# ============================================================
# WORKFLOW STEP DEFINITIONS PER METHOD + STATE
# Each step has: action, wait_days, forms_needed, docs_to_generate,
# who_to_notify, guardrail (what blocks proceeding)
# ============================================================

WORKFLOW_TEMPLATES = {
    "wage_garnishment": {
        "WI": {
            "name": "Wisconsin Wage Garnishment",
            "statute": "WI Stat. § 812.01-812.44",
            "sop_source": "https://www.wicourts.gov/services/public/selfhelp/garnishment.htm",
            "steps": [
                {"step": 1, "action": "File Garnishment Complaint with Court",
                 "description": "File the Earnings Garnishment Complaint, Summons, and Writ (Form CV-421) with the circuit court clerk in the county where the debtor's employer is located.",
                 "forms_needed": ["CV-421"],
                 "docs_to_generate": ["cover_sheet"],
                 "wait_days": 0, "guardrail": None,
                 "cost_type": "filing_fee", "estimated_cost": 20.00},
                {"step": 2, "action": "Serve Debtor with Garnishment Notice",
                 "description": "Serve the debtor with a copy of the garnishment papers. Must be served before or at the same time as the employer.",
                 "forms_needed": [],
                 "docs_to_generate": ["debtor_notice_letter", "proof_of_service"],
                 "wait_days": 0, "guardrail": "step_1_complete",
                 "cost_type": "service_fee", "estimated_cost": 50.00},
                {"step": 3, "action": "Wait — Debtor Notice Period",
                 "description": "Wisconsin requires the debtor to receive notice before the employer begins withholding. Allow time for delivery and debtor response.",
                 "forms_needed": [], "docs_to_generate": [],
                 "wait_days": 10, "guardrail": "step_2_complete",
                 "cost_type": None, "estimated_cost": 0},
                {"step": 4, "action": "Serve Employer with Writ and Instructions",
                 "description": "Serve the employer with the Writ of Garnishment, Garnishee Answer form (GF-101), and levy instructions. Serve via sheriff or process server.",
                 "forms_needed": ["CV-421", "CV-422"],
                 "docs_to_generate": ["sheriff_levy_instructions", "employer_compliance_letter"],
                 "wait_days": 0, "guardrail": "step_3_wait_expired",
                 "cost_type": "service_fee", "estimated_cost": 75.00},
                {"step": 5, "action": "Wait — Employer Response Period",
                 "description": "Employer has 20 days to file their Garnishee Answer (GF-101) with the court. Monitor for response.",
                 "forms_needed": [], "docs_to_generate": [],
                 "wait_days": 20, "guardrail": "step_4_complete",
                 "cost_type": None, "estimated_cost": 0},
                {"step": 6, "action": "Review Employer Response",
                 "description": "Review the employer's Garnishee Answer. Verify employment status, pay frequency, and deduction amounts. If employer fails to respond, proceed to Motion to Compel.",
                 "forms_needed": [],
                 "docs_to_generate": [],
                 "wait_days": 0, "guardrail": "step_5_wait_expired",
                 "decision_point": True,
                 "options": [
                     {"id": "employer_compliant", "label": "Employer is compliant — begin tracking deductions"},
                     {"id": "employer_noncompliant", "label": "Employer failed to respond — file Motion to Compel"},
                     {"id": "debtor_exempt", "label": "Debtor claimed exemption — review exemption worksheet"}
                 ]},
                {"step": 7, "action": "Track Garnishment Payments",
                 "description": "Monitor incoming payments from employer. Wisconsin garnishment continues until judgment is satisfied or 90 days from writ issuance (whichever comes first). Must re-file to continue after 90 days.",
                 "forms_needed": [], "docs_to_generate": [],
                 "wait_days": 90, "guardrail": "step_6_decision_made",
                 "renewal_alert": True,
                 "renewal_note": "Wisconsin garnishment writs expire 90 days from issuance. Re-file to continue."},
                {"step": 8, "action": "Re-File Garnishment (If Balance Remaining)",
                 "description": "If the judgment is not yet satisfied after 90 days, re-file a new garnishment. The system will pre-fill the forms with updated balance information.",
                 "forms_needed": ["CV-421"],
                 "docs_to_generate": ["updated_balance_affidavit", "cover_sheet"],
                 "wait_days": 0, "guardrail": "step_7_renewal_triggered",
                 "cost_type": "filing_fee", "estimated_cost": 20.00,
                 "loops_to_step": 1},
            ]
        },
        "MI": {
            "name": "Michigan Wage Garnishment (Periodic)",
            "statute": "MCL 600.4011-600.4012",
            "sop_source": "https://www.courts.michigan.gov/self-help/money-judgments/",
            "steps": [
                {"step": 1, "action": "File Request and Writ of Garnishment",
                 "description": "File Form MC-12 (Request and Writ of Garnishment - Periodic) with the court that entered the judgment.",
                 "forms_needed": ["MC-12"],
                 "docs_to_generate": ["cover_sheet"],
                 "wait_days": 0, "guardrail": None,
                 "cost_type": "filing_fee", "estimated_cost": 15.00},
                {"step": 2, "action": "Serve Writ on Garnishee (Employer)",
                 "description": "Have the writ served on the employer by a process server or sheriff. The employer is the 'garnishee.'",
                 "forms_needed": ["MC-12", "MC-13"],
                 "docs_to_generate": ["sheriff_levy_instructions", "employer_compliance_letter"],
                 "wait_days": 0, "guardrail": "step_1_complete",
                 "cost_type": "service_fee", "estimated_cost": 50.00},
                {"step": 3, "action": "Send Debtor Notice",
                 "description": "Send the debtor a copy of the writ and the Objection/Exemption form (MC-14). Required within 7 days of service on employer.",
                 "forms_needed": ["MC-14"],
                 "docs_to_generate": ["debtor_notice_letter"],
                 "wait_days": 7, "guardrail": "step_2_complete"},
                {"step": 4, "action": "Wait — Garnishee Disclosure Period",
                 "description": "Employer has 14 days to file the Garnishee Disclosure (MC-13) with the court.",
                 "forms_needed": [], "docs_to_generate": [],
                 "wait_days": 14, "guardrail": "step_3_complete"},
                {"step": 5, "action": "Review Employer Disclosure and Track Payments",
                 "description": "Review MC-13 disclosure. Michigan periodic garnishment continues until satisfied (no 90-day limit like WI). Monitor payments.",
                 "forms_needed": [], "docs_to_generate": [],
                 "wait_days": 0, "guardrail": "step_4_wait_expired",
                 "decision_point": True,
                 "options": [
                     {"id": "employer_compliant", "label": "Employer compliant — track deductions"},
                     {"id": "employer_noncompliant", "label": "Employer failed to disclose — file Motion to Compel"},
                 ]},
            ]
        },
        "IN": {
            "name": "Indiana Proceedings Supplemental — Wage Garnishment",
            "statute": "IC 34-55-8 / IC 34-25-3",
            "sop_source": "https://www.in.gov/courts/self-help/",
            "steps": [
                {"step": 1, "action": "File Proceedings Supplemental",
                 "description": "File Proceedings Supplemental motion. Indiana combines examination with garnishment.",
                 "forms_needed": ["Proceedings_Supplemental"], "docs_to_generate": ["cover_sheet"],
                 "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 25.00},
                {"step": 2, "action": "Serve Debtor — Personal Service Required",
                 "description": "Indiana requires personal service of Proceedings Supplemental order.",
                 "forms_needed": [], "docs_to_generate": ["debtor_notice_letter", "proof_of_service"],
                 "wait_days": 0, "guardrail": "step_1_complete", "cost_type": "service_fee", "estimated_cost": 50.00},
                {"step": 3, "action": "Wait — 10-Day Notice Period",
                 "description": "Debtor must receive minimum 10 days notice before hearing.",
                 "forms_needed": [], "docs_to_generate": [], "wait_days": 10, "guardrail": "step_2_complete"},
                {"step": 4, "action": "Hearing — Request Garnishment Order",
                 "description": "At hearing, request court issue garnishment order to employer. Present employment evidence. IN allows 25% disposable earnings.",
                 "forms_needed": [], "docs_to_generate": ["proposed_garnishment_order"],
                 "wait_days": 0, "guardrail": "step_3_wait_expired", "decision_point": True,
                 "options": [{"id": "order_granted", "label": "Court granted garnishment"},
                             {"id": "debtor_no_show", "label": "Debtor no-show — request body attachment"},
                             {"id": "continued", "label": "Hearing continued"}]},
                {"step": 5, "action": "Serve Employer with Garnishment Order",
                 "forms_needed": [], "docs_to_generate": ["sheriff_levy_instructions", "employer_compliance_letter"],
                 "wait_days": 0, "guardrail": "step_4_decision_made", "cost_type": "service_fee", "estimated_cost": 50.00},
                {"step": 6, "action": "Track Payments Until Satisfied",
                 "description": "IN garnishment continues until judgment satisfied. No 90-day limit.",
                 "forms_needed": [], "docs_to_generate": [], "wait_days": 0, "guardrail": "step_5_complete"},
            ]
        },
        "IL": {
            "name": "Illinois Wage Deduction Proceeding",
            "statute": "735 ILCS 5/12-801 et seq.",
            "sop_source": "https://www.illinoiscourts.gov/",
            "steps": [
                {"step": 1, "action": "File Wage Deduction Summons and Affidavit",
                 "description": "File Wage Deduction Summons (county-specific form) plus affidavit with the court. IL garnishment exempt: greater of 85% of gross or 45x state minimum wage.",
                 "forms_needed": ["Wage_Deduction_Summons", "Affidavit"], "docs_to_generate": ["cover_sheet"],
                 "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 30.00},
                {"step": 2, "action": "Serve Employer (Garnishee)",
                 "description": "Serve employer with summons. Must be served by sheriff or special process server.",
                 "forms_needed": [], "docs_to_generate": ["sheriff_levy_instructions", "employer_compliance_letter"],
                 "wait_days": 0, "guardrail": "step_1_complete", "cost_type": "service_fee", "estimated_cost": 60.00},
                {"step": 3, "action": "Serve Debtor with Notice",
                 "description": "Within 3 days of serving employer, send debtor copy of summons and exemption claim form.",
                 "forms_needed": ["Exemption_Claim_Form"], "docs_to_generate": ["debtor_notice_letter"],
                 "wait_days": 3, "guardrail": "step_2_complete"},
                {"step": 4, "action": "Wait — Employer Answer Period",
                 "description": "Employer has 20 days to file answer. Employer must begin withholding immediately upon service.",
                 "forms_needed": [], "docs_to_generate": [], "wait_days": 20, "guardrail": "step_3_complete"},
                {"step": 5, "action": "Review Employer Answer / Conditional Judgment",
                 "description": "If employer files correct answer and withholds, court enters conditional judgment. If employer fails to answer, file motion for judgment against employer.",
                 "forms_needed": [], "docs_to_generate": [],
                 "wait_days": 0, "guardrail": "step_4_wait_expired", "decision_point": True,
                 "options": [{"id": "employer_compliant", "label": "Employer withholding — track payments"},
                             {"id": "employer_defaulted", "label": "Employer failed to answer — motion for judgment"},
                             {"id": "debtor_exempt", "label": "Debtor claimed exemption — contest or accept"}]},
                {"step": 6, "action": "Track Deductions",
                 "description": "IL wage deduction continues for duration specified by court (typically until satisfied). Must re-serve every 56 days in some counties.",
                 "forms_needed": [], "docs_to_generate": [], "wait_days": 56, "guardrail": "step_5_decision_made",
                 "renewal_alert": True, "renewal_note": "Some IL counties require re-service every 56 days."},
            ]
        },
        "MN": {
            "name": "Minnesota Earnings Garnishment",
            "statute": "MN Stat. § 571.71-571.76",
            "sop_source": "https://www.mncourts.gov/Help-Topics/Garnishment.aspx",
            "steps": [
                {"step": 1, "action": "File Garnishment Summons — Earnings",
                 "description": "File garnishment summons (Form GAR101) and affidavit with the court. MN garnishment exempt: 75% of disposable earnings or 40x federal minimum wage.",
                 "forms_needed": ["GAR101"], "docs_to_generate": ["cover_sheet"],
                 "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 20.00},
                {"step": 2, "action": "Serve Employer and Debtor Simultaneously",
                 "description": "Minnesota requires simultaneous service on both employer and debtor. Include disclosure form (GAR102) and exemption notice with employer copy.",
                 "forms_needed": ["GAR102", "Exemption_Notice"],
                 "docs_to_generate": ["sheriff_levy_instructions", "employer_compliance_letter", "debtor_notice_letter"],
                 "wait_days": 0, "guardrail": "step_1_complete", "cost_type": "service_fee", "estimated_cost": 75.00},
                {"step": 3, "action": "Wait — Debtor Exemption Period",
                 "description": "Debtor has 10 days to claim exemptions after service.",
                 "forms_needed": [], "docs_to_generate": [], "wait_days": 10, "guardrail": "step_2_complete"},
                {"step": 4, "action": "Wait — Employer Disclosure Period",
                 "description": "Employer has 20 days to file Garnishee Disclosure (GAR102) with the court.",
                 "forms_needed": [], "docs_to_generate": [], "wait_days": 20, "guardrail": "step_3_wait_expired"},
                {"step": 5, "action": "Review and Track Payments",
                 "description": "Review employer disclosure. MN garnishment is effective for 70 days from service. Must re-serve for continued garnishment.",
                 "forms_needed": [], "docs_to_generate": [],
                 "wait_days": 70, "guardrail": "step_4_wait_expired",
                 "renewal_alert": True, "renewal_note": "MN garnishment effective 70 days from service. Re-serve to continue.",
                 "decision_point": True,
                 "options": [{"id": "employer_compliant", "label": "Employer compliant — tracking deductions"},
                             {"id": "employer_noncompliant", "label": "Employer failed to disclose — file motion"},
                             {"id": "refile", "label": "70 days expiring — re-serve garnishment"}]},
            ]
        }
    },
    "bank_levy": {
        "WI": {
            "name": "Wisconsin Bank Levy (Non-Earnings Garnishment)",
            "statute": "WI Stat. § 816.04",
            "steps": [
                {"step": 1, "action": "File Non-Earnings Garnishment with Court",
                 "forms_needed": ["CV-425"], "docs_to_generate": ["cover_sheet"],
                 "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 20.00},
                {"step": 2, "action": "Serve Bank with Garnishment Writ",
                 "forms_needed": ["CV-425"],
                 "docs_to_generate": ["bank_levy_notice", "sheriff_levy_instructions"],
                 "wait_days": 0, "guardrail": "step_1_complete", "cost_type": "service_fee", "estimated_cost": 50.00},
                {"step": 3, "action": "Serve Debtor with Notice",
                 "docs_to_generate": ["debtor_notice_letter"], "forms_needed": [],
                 "wait_days": 0, "guardrail": "step_2_complete"},
                {"step": 4, "action": "Wait — Bank Freeze Period",
                 "description": "Bank freezes the account for 20 days. Debtor may claim exemptions during this time.",
                 "forms_needed": [], "docs_to_generate": [],
                 "wait_days": 20, "guardrail": "step_3_complete"},
                {"step": 5, "action": "Collect Frozen Funds",
                 "description": "If no exemption claimed, bank releases frozen funds to the court. If exemption claimed, file objection if appropriate.",
                 "forms_needed": [], "docs_to_generate": [],
                 "wait_days": 0, "guardrail": "step_4_wait_expired",
                 "decision_point": True,
                 "options": [
                     {"id": "funds_released", "label": "Funds released — record payment"},
                     {"id": "exemption_claimed", "label": "Debtor claimed exemption — review and decide"},
                     {"id": "insufficient_funds", "label": "Account empty or insufficient — consider repeat levy later"},
                 ]},
            ]
        }
    },
    "debtor_examination": {
        "WI": {
            "name": "Wisconsin Supplementary Examination",
            "statute": "WI Stat. § 816.03",
            "steps": [
                {"step": 1, "action": "File Motion for Supplementary Examination",
                 "description": "Draft and file a Motion for Order to Appear for Supplementary Examination under WI Stat. § 816.03. Wisconsin does not have a standard form — file a custom motion with the circuit court clerk.",
                 "forms_needed": [], "docs_to_generate": ["motion_for_examination", "proposed_order_to_appear", "cover_sheet"],
                 "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 20.00},
                {"step": 2, "action": "Serve Debtor with Order to Appear",
                 "forms_needed": ["CV-410"], "docs_to_generate": ["debtor_notice_letter", "proof_of_service"],
                 "wait_days": 0, "guardrail": "step_1_complete", "cost_type": "service_fee", "estimated_cost": 50.00},
                {"step": 3, "action": "Wait — Notice Period Before Hearing",
                 "description": "Debtor must have reasonable notice before the hearing date (minimum 10 days).",
                 "forms_needed": [], "docs_to_generate": [],
                 "wait_days": 10, "guardrail": "step_2_complete"},
                {"step": 4, "action": "Prepare Examination Questions",
                 "description": "Prepare written questions to ask the debtor about assets, income, employment, bank accounts, property, and other resources.",
                 "forms_needed": [], "docs_to_generate": ["examination_questions"],
                 "wait_days": 0, "guardrail": "step_3_wait_expired"},
                {"step": 5, "action": "Attend Hearing / Process Results",
                 "description": "Attend the supplementary examination hearing. Record debtor's answers. If debtor fails to appear, file motion for bench warrant.",
                 "forms_needed": [], "docs_to_generate": [],
                 "wait_days": 0, "guardrail": "step_4_complete",
                 "decision_point": True,
                 "options": [
                     {"id": "assets_found", "label": "Assets identified — proceed with enforcement"},
                     {"id": "debtor_no_show", "label": "Debtor failed to appear — request bench warrant"},
                     {"id": "no_assets", "label": "Debtor judgment-proof — place on hold/monitoring"},
                 ]},
            ]
        }
    }
}


# ============================================================
# WORKFLOW INSTANCE MANAGEMENT (Per Case)
# ============================================================

class WorkflowStartRequest(BaseModel):
    case_id: str
    method_id: str
    state: str
    county: str = ""
    case_data: dict = {}
    approval_token: str = ""


class StepCompleteRequest(BaseModel):
    action: str = "complete"  # complete, skip, decision
    decision_id: Optional[str] = None
    notes: Optional[str] = None
    uploaded_file: Optional[str] = None


def _get_workflow_path(case_id: str, method_id: str):
    return os.path.join(WORKFLOWS_DIR, f"CASE-{case_id}", f"{method_id}.json")


def _load_workflow(case_id: str, method_id: str):
    path = _get_workflow_path(case_id, method_id)
    if os.path.exists(path):
        with open(path, 'r') as f:
            return json.load(f)
    return None


def _save_workflow(case_id: str, method_id: str, workflow: dict):
    path = _get_workflow_path(case_id, method_id)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w') as f:
        json.dump(workflow, f, indent=2)


@workflow_engine.post("/start")
async def start_workflow(req: WorkflowStartRequest):
    """Start a new enforcement workflow for a case"""
    # Log approval token if provided
    if req.approval_token:
        try:
            from mongodb_core import get_db as get_main_db
            adb = get_main_db()
            if adb is not None:
                await adb.audit_log.insert_one({"entity_type": "enforcement", "entity_id": req.case_id, "action": "workflow_started_with_approval", "details": {"method": req.method_id, "approval_token": req.approval_token[:8]}, "created_at": datetime.now(timezone.utc).isoformat()})
        except Exception:
            pass
    state = req.state.upper()
    template = WORKFLOW_TEMPLATES.get(req.method_id, {}).get(state)
    if not template:
        return {"error": f"No workflow template for {req.method_id} in {state}",
                "available_states": list(WORKFLOW_TEMPLATES.get(req.method_id, {}).keys())}

    now = datetime.now(timezone.utc)
    workflow = {
        "case_id": req.case_id,
        "method_id": req.method_id,
        "state": state,
        "county": req.county,
        "name": template["name"],
        "statute": template["statute"],
        "case_data": req.case_data,
        "started_at": now.isoformat(),
        "current_step": 1,
        "total_steps": len(template["steps"]),
        "status": "active",
        "steps": [],
        "total_estimated_cost": sum(s.get("estimated_cost", 0) for s in template["steps"]),
    }

    # Initialize all steps
    for step_def in template["steps"]:
        workflow["steps"].append({
            **step_def,
            "status": "pending" if step_def["step"] > 1 else "ready",
            "completed_at": None,
            "wait_expires_at": None,
            "notes": None,
            "decision": None,
        })

    _save_workflow(req.case_id, req.method_id, workflow)

    # Audit log
    try:
        from mongodb_core import get_db as get_main_db
        adb = get_main_db()
        if adb is not None:
            await adb.audit_log.insert_one({
                "entity_type": "enforcement", "entity_id": req.case_id,
                "action": "workflow_started",
                "details": {"method": req.method_id, "name": template["name"],
                            "state": req.state, "total_steps": len(template["steps"])},
                "created_at": datetime.now(timezone.utc).isoformat(),
            })
    except Exception:
        pass

    return {
        "ok": True,
        "workflow_id": f"{req.case_id}_{req.method_id}",
        "name": template["name"],
        "current_step": workflow["steps"][0],
        "total_steps": len(template["steps"]),
        "estimated_cost": workflow["total_estimated_cost"],
    }


@workflow_engine.get("/status/{case_id}/{method_id}")
async def get_workflow_status(case_id: str, method_id: str):
    """Get current workflow status and next action"""
    workflow = _load_workflow(case_id, method_id)
    if not workflow:
        return {"error": "Workflow not found"}

    now = datetime.now(timezone.utc)

    # Find current step and check wait expirations
    current = None
    for step in workflow["steps"]:
        # Check if a wait period has expired
        if step["status"] == "waiting" and step.get("wait_expires_at"):
            expires = datetime.fromisoformat(step["wait_expires_at"].replace("Z", "+00:00"))
            if now >= expires:
                step["status"] = "ready"
                next_step_num = step["step"] + 1
                for s in workflow["steps"]:
                    if s["step"] == next_step_num:
                        s["status"] = "ready"

        if step["status"] in ("ready", "waiting", "action_needed"):
            current = step
            break

    _save_workflow(case_id, method_id, workflow)

    return {
        "case_id": case_id,
        "method": method_id,
        "name": workflow["name"],
        "status": workflow["status"],
        "current_step": current,
        "progress": f"{sum(1 for s in workflow['steps'] if s['status'] == 'completed')}/{workflow['total_steps']}",
        "steps": workflow["steps"],
    }


@workflow_engine.post("/step/{case_id}/{method_id}/{step_num}")
async def complete_workflow_step(case_id: str, method_id: str, step_num: int, req: StepCompleteRequest):
    """Mark a workflow step as complete and advance to next step"""
    workflow = _load_workflow(case_id, method_id)
    if not workflow:
        return {"error": "Workflow not found"}

    now = datetime.now(timezone.utc)
    step = None
    for s in workflow["steps"]:
        if s["step"] == step_num:
            step = s
            break

    if not step:
        return {"error": f"Step {step_num} not found"}

    if step["status"] not in ("ready", "action_needed"):
        return {"error": f"Step {step_num} is {step['status']}, cannot complete"}

    # Complete this step
    step["status"] = "completed"
    step["completed_at"] = now.isoformat()
    step["notes"] = req.notes
    if req.decision_id:
        step["decision"] = req.decision_id

    # Advance to next step
    next_step_num = step_num + 1

    # Handle loops (e.g., re-filing)
    if step.get("loops_to_step") and req.action == "complete":
        next_step_num = step["loops_to_step"]

    for s in workflow["steps"]:
        if s["step"] == next_step_num:
            if s.get("wait_days", 0) > 0 and step.get("wait_days", 0) > 0:
                # This is a waiting step — set the expiration
                s["status"] = "waiting"
                s["wait_expires_at"] = (now + timedelta(days=step["wait_days"])).isoformat()
            else:
                s["status"] = "ready"

    workflow["current_step"] = next_step_num

    # Check if workflow is complete
    all_complete = all(s["status"] == "completed" for s in workflow["steps"])
    if all_complete:
        workflow["status"] = "completed"
        workflow["completed_at"] = now.isoformat()

    _save_workflow(case_id, method_id, workflow)

    return {
        "ok": True,
        "step_completed": step_num,
        "next_step": next_step_num if not all_complete else None,
        "workflow_status": workflow["status"],
    }


@workflow_engine.get("/active")
async def list_active_workflows():
    """List all active enforcement workflows across cases"""
    active = []
    if os.path.exists(WORKFLOWS_DIR):
        for case_dir in os.listdir(WORKFLOWS_DIR):
            case_path = os.path.join(WORKFLOWS_DIR, case_dir)
            if os.path.isdir(case_path):
                for wf_file in os.listdir(case_path):
                    if wf_file.endswith('.json'):
                        with open(os.path.join(case_path, wf_file)) as f:
                            wf = json.load(f)
                        if wf.get("status") == "active":
                            current = None
                            for s in wf["steps"]:
                                if s["status"] in ("ready", "waiting"):
                                    current = s
                                    break
                            active.append({
                                "case_id": wf["case_id"],
                                "method": wf["method_id"],
                                "name": wf["name"],
                                "current_step": current,
                                "progress": f"{sum(1 for s in wf['steps'] if s['status'] == 'completed')}/{wf['total_steps']}",
                            })
    return {"active_workflows": active, "total": len(active)}


@workflow_engine.get("/templates")
async def list_workflow_templates():
    """List all available workflow templates by method + state"""
    result = {}
    for method_id, states in WORKFLOW_TEMPLATES.items():
        result[method_id] = {}
        for state, template in states.items():
            result[method_id][state] = {
                "name": template["name"],
                "statute": template.get("statute", ""),
                "steps": len(template["steps"]),
                "sop_source": template.get("sop_source", ""),
            }
    return {"templates": result}

# ============================================================
# LOAD COMPLETE TEMPLATES
# ============================================================
from workflow_templates_complete import (
    BANK_LEVY_TEMPLATES, DEBTOR_EXAM_TEMPLATES, WRIT_EXECUTION_TEMPLATES,
    ABSTRACT_JUDGMENT_TEMPLATES, JUDGMENT_RENEWAL_TEMPLATES,
    DOMESTICATION_TEMPLATE, MOTION_TO_COMPEL_TEMPLATE, CONTEMPT_TEMPLATE
)

# Merge bank levy templates
if "bank_levy" not in WORKFLOW_TEMPLATES:
    WORKFLOW_TEMPLATES["bank_levy"] = {}
WORKFLOW_TEMPLATES["bank_levy"].update(BANK_LEVY_TEMPLATES)

# Merge debtor exam templates
if "debtor_examination" not in WORKFLOW_TEMPLATES:
    WORKFLOW_TEMPLATES["debtor_examination"] = {}
WORKFLOW_TEMPLATES["debtor_examination"].update(DEBTOR_EXAM_TEMPLATES)

# Add writ of execution
WORKFLOW_TEMPLATES["writ_of_execution"] = WRIT_EXECUTION_TEMPLATES

# Add abstract/lien
WORKFLOW_TEMPLATES["abstract_of_judgment"] = ABSTRACT_JUDGMENT_TEMPLATES

# Add judgment renewal
WORKFLOW_TEMPLATES["judgment_renewal"] = JUDGMENT_RENEWAL_TEMPLATES

# Add domestication (same template all states)
WORKFLOW_TEMPLATES["judgment_domestication"] = {
    state: {**DOMESTICATION_TEMPLATE, "statute": f"{DOMESTICATION_TEMPLATE['statute']} ({state})"}
    for state in ["WI", "MI", "IN", "IL", "MN"]
}

# Add non-compliance (same process all states)
WORKFLOW_TEMPLATES["motion_to_compel"] = {
    state: {**MOTION_TO_COMPEL_TEMPLATE, "statute": f"State civil procedure rules ({state})"}
    for state in ["WI", "MI", "IN", "IL", "MN"]
}
WORKFLOW_TEMPLATES["civil_contempt"] = {
    state: {**CONTEMPT_TEMPLATE, "statute": f"Contempt of court ({state})"}
    for state in ["WI", "MI", "IN", "IL", "MN"]
}

from workflow_templates_complete import (
    SUBPOENA_TEMPLATE, PROPERTY_SEIZURE_TEMPLATE, UCC_FILING_TEMPLATE,
    CHARGING_ORDER_TEMPLATE, TILL_TAP_TEMPLATE, KEEPER_LEVY_TEMPLATE,
    SETTLEMENT_TEMPLATE
)

# Subpoena methods (all use same template across all states)
for method_id in ["subpoena_debtor", "subpoena_third_party", "subpoena_payment_processors",
                   "subpoena_landlords", "subpoena_utilities", "subpoena_tax_records",
                   "employment_verification_court"]:
    WORKFLOW_TEMPLATES[method_id] = {
        state: {**SUBPOENA_TEMPLATE, "name": f"Subpoena Process ({state})",
                "statute": f"State subpoena rules ({state})"}
        for state in ["WI", "MI", "IN", "IL", "MN"]
    }

# Property seizure methods
for method_id in ["personal_property_levy", "vehicle_seizure", "business_equipment_seizure",
                   "inventory_seizure", "boat_rv_seizure", "jewelry_seizure", "safe_deposit_box_levy"]:
    WORKFLOW_TEMPLATES[method_id] = {
        state: {**PROPERTY_SEIZURE_TEMPLATE, "name": f"Property Seizure ({state})",
                "statute": f"Writ of execution ({state})"}
        for state in ["WI", "MI", "IN", "IL", "MN"]
    }

# Business tools
WORKFLOW_TEMPLATES["ucc1_filing"] = {
    state: {**UCC_FILING_TEMPLATE, "statute": f"UCC Article 9 ({state})"}
    for state in ["WI", "MI", "IN", "IL", "MN"]
}
WORKFLOW_TEMPLATES["charging_order"] = {
    state: {**CHARGING_ORDER_TEMPLATE, "statute": f"LLC/Partnership Act ({state})"}
    for state in ["WI", "MI", "IN", "IL", "MN"]
}
WORKFLOW_TEMPLATES["till_tap"] = {
    state: {**TILL_TAP_TEMPLATE, "statute": f"Writ of execution ({state})"}
    for state in ["WI", "MI", "IN", "IL", "MN"]
}
WORKFLOW_TEMPLATES["keeper_levy"] = {
    state: {**KEEPER_LEVY_TEMPLATE, "statute": f"Keeper order ({state})"}
    for state in ["WI", "MI", "IN", "IL", "MN"]
}

# Settlement/compliance
WORKFLOW_TEMPLATES["settlement_pressure"] = {
    state: {**SETTLEMENT_TEMPLATE, "name": f"Settlement Negotiation ({state})"}
    for state in ["WI", "MI", "IN", "IL", "MN"]
}
WORKFLOW_TEMPLATES["compliance_for_relief"] = {
    state: {**SETTLEMENT_TEMPLATE, "name": f"Compliance-for-Relief ({state})"}
    for state in ["WI", "MI", "IN", "IL", "MN"]
}

# Post-judgment interrogatories (use subpoena-like process)
WORKFLOW_TEMPLATES["post_judgment_interrogatories"] = {
    state: {**SUBPOENA_TEMPLATE, "name": f"Post-Judgment Interrogatories ({state})",
            "statute": f"Discovery rules ({state})"}
    for state in ["WI", "MI", "IN", "IL", "MN"]
}
WORKFLOW_TEMPLATES["requests_for_production"] = {
    state: {**SUBPOENA_TEMPLATE, "name": f"Requests for Production ({state})",
            "statute": f"Discovery rules ({state})"}
    for state in ["WI", "MI", "IN", "IL", "MN"]
}


# ============================================================
# DISCOVERY RESULTS CAPTURE
# After completing a discovery step (debtor exam, interrogatories, etc.),
# capture what was found and feed it back into the Intelligence system
# ============================================================

class DiscoveryResultsRequest(BaseModel):
    case_id: str
    method_id: str
    step_num: int
    # What was discovered
    employer_name: Optional[str] = None
    employer_address: Optional[str] = None
    employer_phone: Optional[str] = None
    bank_name: Optional[str] = None
    bank_branch: Optional[str] = None
    property_address: Optional[str] = None
    property_value: Optional[str] = None
    business_name: Optional[str] = None
    vehicles: Optional[str] = None
    income_amount: Optional[str] = None
    other_assets: Optional[str] = None
    notes: str = ""
    debtor_appeared: bool = True


@workflow_engine.post("/discovery-results")
async def capture_discovery_results(req: DiscoveryResultsRequest):
    """Capture results from a discovery step (debtor exam, interrogatories, etc.)
    and feed them back into the intelligence system via case status flags."""

    results_captured = []
    flags_set = []

    # Set case status flags based on what was discovered
    from case_status_flags import get_case_flags, _load_flags, _save_flags, CASE_STATUS_FLAG_DEFINITIONS
    flags_data = _load_flags()
    if req.case_id not in flags_data:
        flags_data[req.case_id] = {}

    now = datetime.now(timezone.utc).isoformat()

    if req.employer_name:
        results_captured.append({"field": "employer_name", "value": req.employer_name})
        flags_data[req.case_id]["employer_verified"] = {
            "value": True, "set_at": now, "set_by": "discovery_results",
            "source": f"{req.method_id}_step_{req.step_num}",
            "notes": f"Employer: {req.employer_name} at {req.employer_address or 'address pending'}",
        }
        flags_set.append("employer_verified")

    if req.bank_name:
        results_captured.append({"field": "bank_name", "value": req.bank_name})
        flags_data[req.case_id]["bank_verified"] = {
            "value": True, "set_at": now, "set_by": "discovery_results",
            "source": f"{req.method_id}_step_{req.step_num}",
            "notes": f"Bank: {req.bank_name} branch: {req.bank_branch or 'unknown'}",
        }
        flags_set.append("bank_verified")

    if req.property_address:
        results_captured.append({"field": "property_address", "value": req.property_address})
        flags_data[req.case_id]["real_property_verified"] = {
            "value": True, "set_at": now, "set_by": "discovery_results",
            "source": f"{req.method_id}_step_{req.step_num}",
            "notes": f"Property: {req.property_address}",
        }
        flags_set.append("real_property_verified")

    if req.business_name:
        results_captured.append({"field": "business_name", "value": req.business_name})
        flags_data[req.case_id]["business_verified"] = {
            "value": True, "set_at": now, "set_by": "discovery_results",
            "source": f"{req.method_id}_step_{req.step_num}",
            "notes": f"Business: {req.business_name}",
        }
        flags_set.append("business_verified")

    if req.vehicles:
        results_captured.append({"field": "vehicles", "value": req.vehicles})
        flags_data[req.case_id]["vehicles_verified"] = {
            "value": True, "set_at": now, "set_by": "discovery_results",
            "source": f"{req.method_id}_step_{req.step_num}",
            "notes": f"Vehicles: {req.vehicles}",
        }
        flags_set.append("vehicles_verified")

    if not req.debtor_appeared:
        flags_data[req.case_id]["debtor_failed_to_appear"] = {
            "value": True, "set_at": now, "set_by": "discovery_results",
            "source": f"{req.method_id}_step_{req.step_num}",
            "notes": "Debtor failed to appear at examination",
        }
        flags_set.append("debtor_failed_to_appear")

    # Mark exam as completed
    flags_data[req.case_id]["debtor_exam_completed"] = {
        "value": True, "set_at": now, "set_by": "discovery_results",
        "source": f"{req.method_id}_step_{req.step_num}",
    }
    flags_set.append("debtor_exam_completed")

    _save_flags(flags_data)

    # Determine what enforcement methods are now unlocked
    newly_unlocked = []
    for flag in flags_set:
        flag_def = CASE_STATUS_FLAG_DEFINITIONS.get(flag, {})
        unlocks = flag_def.get("unlocks", [])
        newly_unlocked.extend(unlocks)

    # Audit log
    try:
        from mongodb_core import get_db as get_main_db
        adb = get_main_db()
        if adb is not None:
            await adb.audit_log.insert_one({
                "entity_type": "enforcement", "entity_id": req.case_id,
                "action": "discovery_results_captured",
                "details": {"method": req.method_id, "fields_found": len(results_captured),
                            "flags_set": flags_set, "methods_unlocked": list(set(newly_unlocked)),
                            "debtor_appeared": req.debtor_appeared},
                "created_at": now,
            })
    except Exception:
        pass

    return {
        "ok": True,
        "case_id": req.case_id,
        "results_captured": len(results_captured),
        "fields": results_captured,
        "flags_set": flags_set,
        "newly_unlocked_methods": list(set(newly_unlocked)),
        "note": "Discovery results saved. Go to the Enforcement tab to see newly available actions." if newly_unlocked else
                "Discovery results saved. No new enforcement methods unlocked yet.",
    }


# ============================================================
# COURT FILING LINKS PER STATE
# ============================================================

COURT_FILING_LINKS = {
    "WI": {
        "name": "Wisconsin Circuit Court eFiling",
        "url": "https://efiling.wicourts.gov/",
        "notes": "Log in with your WCCA/eFiling account",
        "search_url": "https://wcca.wicourts.gov/",
    },
    "MI": {
        "name": "Michigan Courts eFiling",
        "url": "https://mifile.courts.michigan.gov/",
        "notes": "MiFile electronic filing system",
        "search_url": "https://courts.michigan.gov/",
    },
    "IN": {
        "name": "Indiana Courts eFiling",
        "url": "https://public.courts.in.gov/efilingportal/",
        "notes": "Odyssey File & Serve",
        "search_url": "https://public.courts.in.gov/mycase/",
    },
    "IL": {
        "name": "Illinois Circuit Court eFiling",
        "url": "https://efile.illinoiscourts.gov/",
        "notes": "File & ServeXpress or Odyssey eFileIL",
        "search_url": "https://www.illinoiscourts.gov/",
    },
    "MN": {
        "name": "Minnesota Courts eFiling",
        "url": "https://minnesota.tylerhost.net/ofsweb/",
        "notes": "Odyssey File & Serve",
        "search_url": "https://www.mncourts.gov/",
    },
}


@workflow_engine.get("/court-links/{state}")
async def get_court_filing_links(state: str):
    """Get e-filing and court search links for a state"""
    s = state.upper()
    links = COURT_FILING_LINKS.get(s)
    if not links:
        return {"error": f"No court links for {s}"}
    return {"state": s, **links}


@workflow_engine.get("/court-links")
async def get_all_court_links():
    """Get all court filing links"""
    return {"courts": COURT_FILING_LINKS}
