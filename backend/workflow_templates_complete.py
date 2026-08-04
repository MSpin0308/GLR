"""Complete workflow templates for all enforcement methods across all 5 states.
This is appended to WORKFLOW_TEMPLATES in workflow_engine.py"""

# Bank Levy templates for all states
BANK_LEVY_TEMPLATES = {
    "MI": {
        "name": "Michigan Bank Levy (Non-Periodic Garnishment)",
        "statute": "MCL 600.6104",
        "steps": [
            {"step": 1, "action": "File Writ of Garnishment (Non-Periodic)", "description": "File MC-12 as non-periodic garnishment targeting bank account.",
             "forms_needed": ["MC-12"], "docs_to_generate": ["cover_sheet"], "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 15.00},
            {"step": 2, "action": "Serve Bank with Writ", "description": "Serve the bank with the writ. Bank must freeze account upon service.",
             "forms_needed": [], "docs_to_generate": ["bank_levy_notice", "sheriff_levy_instructions"], "wait_days": 0, "guardrail": "step_1_complete", "cost_type": "service_fee", "estimated_cost": 50.00},
            {"step": 3, "action": "Serve Debtor with Notice", "description": "Send debtor copy of writ and exemption claim form MC-14 within 7 days.",
             "forms_needed": ["MC-14"], "docs_to_generate": ["debtor_notice_letter"], "wait_days": 7, "guardrail": "step_2_complete"},
            {"step": 4, "action": "Wait — Bank Disclosure + Exemption Period", "description": "Bank files disclosure (MC-13). Debtor has 14 days to claim exemptions.",
             "forms_needed": [], "docs_to_generate": [], "wait_days": 14, "guardrail": "step_3_complete"},
            {"step": 5, "action": "Collect or Contest", "wait_days": 0, "guardrail": "step_4_wait_expired", "decision_point": True,
             "forms_needed": [], "docs_to_generate": [],
             "options": [{"id": "funds_released", "label": "Funds released — record payment"},
                        {"id": "exemption_claimed", "label": "Exemption claimed — review/contest"},
                        {"id": "no_funds", "label": "Insufficient funds — try again later"}]},
        ]
    },
    "IN": {
        "name": "Indiana Bank Levy via Proceedings Supplemental",
        "statute": "IC 34-55-1 / IC 34-25-3",
        "steps": [
            {"step": 1, "action": "File Proceedings Supplemental", "forms_needed": ["Proceedings_Supplemental"], "docs_to_generate": ["cover_sheet"],
             "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 25.00},
            {"step": 2, "action": "Obtain Court Order Directing Bank", "description": "At hearing, request order freezing and turning over bank funds.",
             "forms_needed": [], "docs_to_generate": ["proposed_turnover_order"], "wait_days": 0, "guardrail": "step_1_complete"},
            {"step": 3, "action": "Serve Bank with Court Order", "forms_needed": [], "docs_to_generate": ["bank_levy_notice", "sheriff_levy_instructions"],
             "wait_days": 0, "guardrail": "step_2_complete", "cost_type": "service_fee", "estimated_cost": 50.00},
            {"step": 4, "action": "Collect Funds", "forms_needed": [], "docs_to_generate": [], "wait_days": 10, "guardrail": "step_3_complete",
             "decision_point": True,
             "options": [{"id": "funds_collected", "label": "Funds collected"}, {"id": "no_funds", "label": "Account empty"}]},
        ]
    },
    "IL": {
        "name": "Illinois Non-Wage Garnishment (Citation to Discover Assets)",
        "statute": "735 ILCS 5/2-1402",
        "steps": [
            {"step": 1, "action": "File Citation to Discover Assets", "forms_needed": ["Citation_Discover_Assets"], "docs_to_generate": ["cover_sheet"],
             "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 30.00},
            {"step": 2, "action": "Serve Citation on Bank (Third-Party Citation)", "forms_needed": [], "docs_to_generate": ["bank_levy_notice"],
             "wait_days": 0, "guardrail": "step_1_complete", "cost_type": "service_fee", "estimated_cost": 60.00},
            {"step": 3, "action": "Wait — Bank Response Period", "description": "Bank has until return date to respond. Assets frozen.",
             "forms_needed": [], "docs_to_generate": [], "wait_days": 21, "guardrail": "step_2_complete"},
            {"step": 4, "action": "Turnover Hearing", "forms_needed": [], "docs_to_generate": [], "wait_days": 0, "guardrail": "step_3_wait_expired",
             "decision_point": True,
             "options": [{"id": "turnover_granted", "label": "Turnover ordered"}, {"id": "contested", "label": "Contested — set hearing"}]},
        ]
    },
    "MN": {
        "name": "Minnesota Non-Earnings Garnishment (Bank Levy)",
        "statute": "MN Stat. § 571.71",
        "steps": [
            {"step": 1, "action": "File Garnishment Summons — Non-Earnings", "forms_needed": ["GAR201"], "docs_to_generate": ["cover_sheet"],
             "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 20.00},
            {"step": 2, "action": "Serve Bank and Debtor Simultaneously", "forms_needed": ["GAR202"], "docs_to_generate": ["bank_levy_notice", "debtor_notice_letter"],
             "wait_days": 0, "guardrail": "step_1_complete", "cost_type": "service_fee", "estimated_cost": 75.00},
            {"step": 3, "action": "Wait — Exemption Period (10 days)", "forms_needed": [], "docs_to_generate": [], "wait_days": 10, "guardrail": "step_2_complete"},
            {"step": 4, "action": "Wait — Bank Disclosure (20 days)", "forms_needed": [], "docs_to_generate": [], "wait_days": 20, "guardrail": "step_3_wait_expired"},
            {"step": 5, "action": "Collect Funds", "forms_needed": [], "docs_to_generate": [], "wait_days": 0, "guardrail": "step_4_wait_expired",
             "decision_point": True,
             "options": [{"id": "collected", "label": "Funds collected"}, {"id": "exempt", "label": "Exemption claimed"}, {"id": "empty", "label": "Account empty"}]},
        ]
    },
}

# Debtor Examination templates
DEBTOR_EXAM_TEMPLATES = {
    "MI": {
        "name": "Michigan Discovery Subpoena / Debtor Examination",
        "statute": "MCR 2.621",
        "steps": [
            {"step": 1, "action": "File Order for Discovery Subpoena", "forms_needed": ["MC-30"], "docs_to_generate": ["cover_sheet"],
             "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 15.00},
            {"step": 2, "action": "Serve Debtor with Subpoena", "forms_needed": [], "docs_to_generate": ["debtor_notice_letter", "proof_of_service"],
             "wait_days": 0, "guardrail": "step_1_complete", "cost_type": "service_fee", "estimated_cost": 50.00},
            {"step": 3, "action": "Wait — Notice Period (14 days)", "forms_needed": [], "docs_to_generate": [], "wait_days": 14, "guardrail": "step_2_complete"},
            {"step": 4, "action": "Prepare Examination Questions", "forms_needed": [], "docs_to_generate": ["examination_questions"],
             "wait_days": 0, "guardrail": "step_3_wait_expired"},
            {"step": 5, "action": "Conduct Examination", "forms_needed": [], "docs_to_generate": [], "wait_days": 0, "guardrail": "step_4_complete",
             "decision_point": True,
             "options": [{"id": "assets_found", "label": "Assets discovered — proceed with enforcement"},
                        {"id": "no_show", "label": "Debtor no-show — request bench warrant (MCR 2.621(E))"},
                        {"id": "judgment_proof", "label": "Judgment-proof — hold and monitor"}]},
        ]
    },
    "IN": {
        "name": "Indiana Proceedings Supplemental (Examination)",
        "statute": "IC 34-55-8",
        "steps": [
            {"step": 1, "action": "File Proceedings Supplemental", "forms_needed": ["Proceedings_Supplemental"], "docs_to_generate": ["cover_sheet"],
             "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 25.00},
            {"step": 2, "action": "Serve Debtor — Personal Service", "forms_needed": [], "docs_to_generate": ["debtor_notice_letter", "proof_of_service"],
             "wait_days": 0, "guardrail": "step_1_complete", "cost_type": "service_fee", "estimated_cost": 50.00},
            {"step": 3, "action": "Wait — 10-Day Notice", "forms_needed": [], "docs_to_generate": [], "wait_days": 10, "guardrail": "step_2_complete"},
            {"step": 4, "action": "Hearing + Examination", "forms_needed": [], "docs_to_generate": ["examination_questions"],
             "wait_days": 0, "guardrail": "step_3_wait_expired", "decision_point": True,
             "options": [{"id": "assets_found", "label": "Assets found"},
                        {"id": "no_show", "label": "No-show — body attachment"},
                        {"id": "judgment_proof", "label": "Judgment-proof"}]},
        ]
    },
    "IL": {
        "name": "Illinois Citation to Discover Assets (Debtor Exam)",
        "statute": "735 ILCS 5/2-1402",
        "steps": [
            {"step": 1, "action": "File Citation to Discover Assets", "forms_needed": ["Citation_Discover_Assets"], "docs_to_generate": ["cover_sheet"],
             "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 30.00},
            {"step": 2, "action": "Serve Citation on Debtor", "forms_needed": [], "docs_to_generate": ["debtor_notice_letter", "proof_of_service"],
             "wait_days": 0, "guardrail": "step_1_complete", "cost_type": "service_fee", "estimated_cost": 60.00},
            {"step": 3, "action": "Wait — Return Date", "description": "Citation return date typically 21-30 days from service.",
             "forms_needed": [], "docs_to_generate": [], "wait_days": 21, "guardrail": "step_2_complete"},
            {"step": 4, "action": "Examination Hearing", "forms_needed": [], "docs_to_generate": ["examination_questions"],
             "wait_days": 0, "guardrail": "step_3_wait_expired", "decision_point": True,
             "options": [{"id": "assets_found", "label": "Assets discovered"},
                        {"id": "no_show", "label": "No-show — rule to show cause / body attachment"},
                        {"id": "judgment_proof", "label": "Judgment-proof — hold"}]},
        ]
    },
    "MN": {
        "name": "Minnesota Execution Docket Hearing / Debtor Examination",
        "statute": "MN Stat. § 571.51",
        "steps": [
            {"step": 1, "action": "File Motion for Debtor Examination", "forms_needed": ["Debtor_Exam_Motion"], "docs_to_generate": ["cover_sheet"],
             "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 20.00},
            {"step": 2, "action": "Serve Debtor with Order", "forms_needed": [], "docs_to_generate": ["debtor_notice_letter", "proof_of_service"],
             "wait_days": 0, "guardrail": "step_1_complete", "cost_type": "service_fee", "estimated_cost": 50.00},
            {"step": 3, "action": "Wait — 10-Day Notice", "forms_needed": [], "docs_to_generate": [], "wait_days": 10, "guardrail": "step_2_complete"},
            {"step": 4, "action": "Conduct Examination", "forms_needed": [], "docs_to_generate": ["examination_questions"],
             "wait_days": 0, "guardrail": "step_3_wait_expired", "decision_point": True,
             "options": [{"id": "assets_found", "label": "Assets discovered"},
                        {"id": "no_show", "label": "No-show — contempt proceedings"},
                        {"id": "judgment_proof", "label": "Judgment-proof — monitor"}]},
        ]
    },
}

# Writ of Execution / Property Levy
WRIT_EXECUTION_TEMPLATES = {
    "WI": {"name": "Wisconsin Writ of Execution", "statute": "WI Stat. § 815.01",
        "steps": [
            {"step": 1, "action": "File Writ of Execution", "forms_needed": ["CV-401"], "docs_to_generate": ["cover_sheet"], "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 20.00},
            {"step": 2, "action": "Deliver to Sheriff with Levy Instructions", "forms_needed": [], "docs_to_generate": ["sheriff_levy_instructions", "property_description"], "wait_days": 0, "guardrail": "step_1_complete", "cost_type": "service_fee", "estimated_cost": 100.00},
            {"step": 3, "action": "Sheriff Executes Levy", "forms_needed": [], "docs_to_generate": [], "wait_days": 30, "guardrail": "step_2_complete"},
            {"step": 4, "action": "Sheriff's Sale (if applicable)", "forms_needed": [], "docs_to_generate": [], "wait_days": 0, "guardrail": "step_3_wait_expired",
             "decision_point": True, "options": [{"id": "assets_seized", "label": "Assets seized"}, {"id": "nothing_found", "label": "No leviable assets found"}]},
        ]},
    "MI": {"name": "Michigan Writ of Execution", "statute": "MCL 600.6001", "steps": [
            {"step": 1, "action": "File Writ of Execution", "forms_needed": ["MC-09"], "docs_to_generate": ["cover_sheet"], "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 15.00},
            {"step": 2, "action": "Deliver to Sheriff/Court Officer", "forms_needed": [], "docs_to_generate": ["sheriff_levy_instructions", "property_description"], "wait_days": 0, "guardrail": "step_1_complete", "cost_type": "service_fee", "estimated_cost": 75.00},
            {"step": 3, "action": "Officer Executes Levy (30 days)", "forms_needed": [], "docs_to_generate": [], "wait_days": 30, "guardrail": "step_2_complete"},
            {"step": 4, "action": "Review Results", "forms_needed": [], "docs_to_generate": [], "wait_days": 0, "guardrail": "step_3_wait_expired",
             "decision_point": True, "options": [{"id": "seized", "label": "Assets seized/sold"}, {"id": "nothing", "label": "No leviable assets"}]},
        ]},
    "IN": {"name": "Indiana Writ of Execution", "statute": "IC 34-55-1-2", "steps": [
            {"step": 1, "action": "File Praecipe for Writ of Execution", "forms_needed": ["Praecipe_Execution"], "docs_to_generate": ["cover_sheet"], "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 25.00},
            {"step": 2, "action": "Deliver to Sheriff", "forms_needed": [], "docs_to_generate": ["sheriff_levy_instructions"], "wait_days": 0, "guardrail": "step_1_complete", "cost_type": "service_fee", "estimated_cost": 75.00},
            {"step": 3, "action": "Sheriff Executes (180 days)", "forms_needed": [], "docs_to_generate": [], "wait_days": 180, "guardrail": "step_2_complete", "renewal_alert": True, "renewal_note": "IN writ valid 180 days"},
            {"step": 4, "action": "Review Results", "forms_needed": [], "docs_to_generate": [], "wait_days": 0, "guardrail": "step_3_wait_expired", "decision_point": True, "options": [{"id": "seized", "label": "Assets seized"}, {"id": "nothing", "label": "Nothing found"}, {"id": "refile", "label": "Re-file writ"}]},
        ]},
    "IL": {"name": "Illinois Writ of Execution", "statute": "735 ILCS 5/12-101", "steps": [
            {"step": 1, "action": "File Writ of Execution", "forms_needed": ["Writ_Execution"], "docs_to_generate": ["cover_sheet"], "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 30.00},
            {"step": 2, "action": "Deliver to Sheriff", "forms_needed": [], "docs_to_generate": ["sheriff_levy_instructions"], "wait_days": 0, "guardrail": "step_1_complete", "cost_type": "service_fee", "estimated_cost": 60.00},
            {"step": 3, "action": "Sheriff Executes", "forms_needed": [], "docs_to_generate": [], "wait_days": 30, "guardrail": "step_2_complete"},
            {"step": 4, "action": "Review Results", "forms_needed": [], "docs_to_generate": [], "wait_days": 0, "guardrail": "step_3_wait_expired", "decision_point": True, "options": [{"id": "seized", "label": "Assets seized"}, {"id": "nothing", "label": "Nothing found"}]},
        ]},
    "MN": {"name": "Minnesota Writ of Execution", "statute": "MN Stat. § 550.01", "steps": [
            {"step": 1, "action": "File Writ of Execution", "forms_needed": ["Writ_Execution"], "docs_to_generate": ["cover_sheet"], "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 20.00},
            {"step": 2, "action": "Deliver to Sheriff", "forms_needed": [], "docs_to_generate": ["sheriff_levy_instructions"], "wait_days": 0, "guardrail": "step_1_complete", "cost_type": "service_fee", "estimated_cost": 75.00},
            {"step": 3, "action": "Sheriff Executes (60 days)", "forms_needed": [], "docs_to_generate": [], "wait_days": 60, "guardrail": "step_2_complete"},
            {"step": 4, "action": "Review Results", "forms_needed": [], "docs_to_generate": [], "wait_days": 0, "guardrail": "step_3_wait_expired", "decision_point": True, "options": [{"id": "seized", "label": "Assets seized"}, {"id": "nothing", "label": "Nothing found"}]},
        ]},
}

# Abstract of Judgment / Judgment Lien
ABSTRACT_JUDGMENT_TEMPLATES = {
    "WI": {"name": "Wisconsin Judgment Lien Filing", "statute": "WI Stat. § 806.15", "steps": [
            {"step": 1, "action": "Obtain Certified Copy of Judgment", "forms_needed": [], "docs_to_generate": ["cover_sheet"], "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 10.00},
            {"step": 2, "action": "File Transcript/Docket in Target County", "forms_needed": ["Judgment_Transcript"], "docs_to_generate": [], "wait_days": 0, "guardrail": "step_1_complete", "cost_type": "filing_fee", "estimated_cost": 5.00},
            {"step": 3, "action": "Confirm Lien Recorded", "forms_needed": [], "docs_to_generate": [], "wait_days": 5, "guardrail": "step_2_complete"},
        ]},
    "MI": {"name": "Michigan Judgment Lien", "statute": "MCL 600.2081", "steps": [
            {"step": 1, "action": "Obtain Certified Judgment", "forms_needed": [], "docs_to_generate": [], "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 10.00},
            {"step": 2, "action": "File with Register of Deeds in Target County", "forms_needed": [], "docs_to_generate": ["cover_sheet"], "wait_days": 0, "guardrail": "step_1_complete", "cost_type": "filing_fee", "estimated_cost": 15.00},
            {"step": 3, "action": "Confirm Recording", "forms_needed": [], "docs_to_generate": [], "wait_days": 5, "guardrail": "step_2_complete"},
        ]},
    "IN": {"name": "Indiana Abstract of Judgment", "statute": "IC 34-55-9-2", "steps": [
            {"step": 1, "action": "Obtain Abstract of Judgment from Clerk", "forms_needed": ["Abstract_Judgment"], "docs_to_generate": [], "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 10.00},
            {"step": 2, "action": "Record Abstract in Target County", "forms_needed": [], "docs_to_generate": [], "wait_days": 0, "guardrail": "step_1_complete", "cost_type": "filing_fee", "estimated_cost": 10.00},
            {"step": 3, "action": "Confirm Lien Effective", "forms_needed": [], "docs_to_generate": [], "wait_days": 5, "guardrail": "step_2_complete"},
        ]},
    "IL": {"name": "Illinois Memorandum of Judgment", "statute": "735 ILCS 5/12-101", "steps": [
            {"step": 1, "action": "File Memorandum of Judgment with County Recorder", "forms_needed": ["Memorandum_Judgment"], "docs_to_generate": [], "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 30.00},
            {"step": 2, "action": "Confirm Recording", "forms_needed": [], "docs_to_generate": [], "wait_days": 5, "guardrail": "step_1_complete"},
        ]},
    "MN": {"name": "Minnesota Judgment Lien (Docket)", "statute": "MN Stat. § 548.09", "steps": [
            {"step": 1, "action": "File Judgment with Court Administrator in Target County", "forms_needed": ["Judgment_Transcript"], "docs_to_generate": [], "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 10.00},
            {"step": 2, "action": "Confirm Docketing — Lien Attaches to All Real Property in County", "forms_needed": [], "docs_to_generate": [], "wait_days": 5, "guardrail": "step_1_complete"},
        ]},
}

# Judgment Renewal
JUDGMENT_RENEWAL_TEMPLATES = {
    "WI": {"name": "Wisconsin Judgment Renewal", "statute": "WI Stat. § 806.15(4)", "steps": [
            {"step": 1, "action": "File Renewal Motion (Before 20-Year Expiration)", "forms_needed": ["CV-406"], "docs_to_generate": ["affidavit_of_balance"], "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 20.00},
            {"step": 2, "action": "Confirm Renewal Entered", "forms_needed": [], "docs_to_generate": [], "wait_days": 10, "guardrail": "step_1_complete"},
        ]},
    "MI": {"name": "Michigan Judgment Renewal", "statute": "MCL 600.5809(3)", "steps": [
            {"step": 1, "action": "File Motion to Renew (Before 10-Year Expiration)", "forms_needed": ["Renewal_Motion"], "docs_to_generate": ["affidavit_of_balance", "cover_sheet"], "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 15.00},
            {"step": 2, "action": "Serve Debtor with Renewal Motion", "forms_needed": [], "docs_to_generate": ["debtor_notice_letter"], "wait_days": 0, "guardrail": "step_1_complete", "cost_type": "service_fee", "estimated_cost": 50.00},
            {"step": 3, "action": "Wait — Response Period (21 days)", "forms_needed": [], "docs_to_generate": [], "wait_days": 21, "guardrail": "step_2_complete"},
            {"step": 4, "action": "Court Enters Renewed Judgment", "forms_needed": [], "docs_to_generate": [], "wait_days": 0, "guardrail": "step_3_wait_expired"},
        ]},
    "IN": {"name": "Indiana Judgment Renewal (Dormancy Revival)", "statute": "IC 34-11-2-12", "steps": [
            {"step": 1, "action": "File Proceedings Supplemental to Revive (Before 20-Year Limit)", "forms_needed": ["Revival_Motion"], "docs_to_generate": ["affidavit_of_balance"], "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 25.00},
            {"step": 2, "action": "Serve Debtor", "forms_needed": [], "docs_to_generate": ["debtor_notice_letter"], "wait_days": 0, "guardrail": "step_1_complete", "cost_type": "service_fee", "estimated_cost": 50.00},
            {"step": 3, "action": "Court Grants Revival", "forms_needed": [], "docs_to_generate": [], "wait_days": 14, "guardrail": "step_2_complete"},
        ]},
    "IL": {"name": "Illinois Judgment Revival", "statute": "735 ILCS 5/12-108", "steps": [
            {"step": 1, "action": "File Revival Action (Before 7-Year Expiration)", "description": "IL judgments expire 7 years but can be revived up to 20 years total.",
             "forms_needed": ["Revival_Petition"], "docs_to_generate": ["affidavit_of_balance"], "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 30.00},
            {"step": 2, "action": "Serve Debtor with Revival Petition", "forms_needed": [], "docs_to_generate": ["debtor_notice_letter"], "wait_days": 0, "guardrail": "step_1_complete", "cost_type": "service_fee", "estimated_cost": 60.00},
            {"step": 3, "action": "Wait — Response Period (30 days)", "forms_needed": [], "docs_to_generate": [], "wait_days": 30, "guardrail": "step_2_complete"},
            {"step": 4, "action": "Court Enters Revival Order", "forms_needed": [], "docs_to_generate": [], "wait_days": 0, "guardrail": "step_3_wait_expired"},
        ]},
    "MN": {"name": "Minnesota Judgment Renewal", "statute": "MN Stat. § 548.09", "steps": [
            {"step": 1, "action": "File Motion to Renew (Before 10-Year Expiration)", "forms_needed": ["Renewal_Motion"], "docs_to_generate": ["affidavit_of_balance"], "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 20.00},
            {"step": 2, "action": "Serve Debtor", "forms_needed": [], "docs_to_generate": ["debtor_notice_letter"], "wait_days": 0, "guardrail": "step_1_complete", "cost_type": "service_fee", "estimated_cost": 50.00},
            {"step": 3, "action": "Court Enters Renewal", "forms_needed": [], "docs_to_generate": [], "wait_days": 14, "guardrail": "step_2_complete"},
        ]},
}

# Judgment Domestication (UEFJA — same process all states)
DOMESTICATION_TEMPLATE = {
    "name": "Judgment Domestication (UEFJA)",
    "statute": "Uniform Enforcement of Foreign Judgments Act",
    "steps": [
        {"step": 1, "action": "Obtain Certified/Authenticated Copy of Foreign Judgment", "forms_needed": [], "docs_to_generate": [], "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 25.00},
        {"step": 2, "action": "File Foreign Judgment in Target State Court", "forms_needed": ["Foreign_Judgment_Filing"], "docs_to_generate": ["domestication_affidavit", "cover_sheet"], "wait_days": 0, "guardrail": "step_1_complete", "cost_type": "filing_fee", "estimated_cost": 50.00},
        {"step": 3, "action": "Send Notice to Debtor of Filed Foreign Judgment", "forms_needed": [], "docs_to_generate": ["debtor_notice_letter", "proof_of_service"], "wait_days": 0, "guardrail": "step_2_complete", "cost_type": "service_fee", "estimated_cost": 50.00},
        {"step": 4, "action": "Wait — Debtor Response Period (30 days)", "description": "Debtor may challenge domestication within 30 days.", "forms_needed": [], "docs_to_generate": [], "wait_days": 30, "guardrail": "step_3_complete"},
        {"step": 5, "action": "Judgment Effective — Begin Enforcement", "forms_needed": [], "docs_to_generate": [], "wait_days": 0, "guardrail": "step_4_wait_expired", "decision_point": True, "options": [{"id": "proceed", "label": "No challenge — proceed with enforcement"}, {"id": "challenged", "label": "Debtor challenged — respond to motion"}]},
    ]
}

# Non-Compliance templates (same process across states with minor variations)
MOTION_TO_COMPEL_TEMPLATE = {
    "name": "Motion to Compel Discovery",
    "steps": [
        {"step": 1, "action": "File Motion to Compel + Brief", "forms_needed": [], "docs_to_generate": ["motion_brief", "proposed_order", "cover_sheet"], "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 20.00},
        {"step": 2, "action": "Serve on Debtor/Non-Compliant Party", "forms_needed": [], "docs_to_generate": ["proof_of_service"], "wait_days": 0, "guardrail": "step_1_complete", "cost_type": "service_fee", "estimated_cost": 50.00},
        {"step": 3, "action": "Wait — Response Period", "forms_needed": [], "docs_to_generate": [], "wait_days": 14, "guardrail": "step_2_complete"},
        {"step": 4, "action": "Hearing on Motion", "forms_needed": [], "docs_to_generate": [], "wait_days": 0, "guardrail": "step_3_wait_expired", "decision_point": True, "options": [{"id": "granted", "label": "Motion granted — compliance ordered"}, {"id": "denied", "label": "Motion denied"}, {"id": "sanctions", "label": "Sanctions imposed"}]},
    ]
}

CONTEMPT_TEMPLATE = {
    "name": "Civil Contempt Proceedings",
    "steps": [
        {"step": 1, "action": "File Contempt Motion + Affidavit", "forms_needed": [], "docs_to_generate": ["contempt_motion", "affidavit", "proposed_order"], "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 20.00},
        {"step": 2, "action": "Serve Debtor with Show Cause Order", "forms_needed": [], "docs_to_generate": ["debtor_notice_letter", "proof_of_service"], "wait_days": 0, "guardrail": "step_1_complete", "cost_type": "service_fee", "estimated_cost": 50.00},
        {"step": 3, "action": "Wait — Notice Period Before Hearing", "forms_needed": [], "docs_to_generate": [], "wait_days": 14, "guardrail": "step_2_complete"},
        {"step": 4, "action": "Contempt Hearing", "forms_needed": [], "docs_to_generate": [], "wait_days": 0, "guardrail": "step_3_wait_expired", "decision_point": True, "options": [{"id": "found_contempt", "label": "Found in contempt — sanctions/jail"}, {"id": "purged", "label": "Debtor complied — contempt purged"}, {"id": "no_show", "label": "No-show — bench warrant"}]},
    ]
}

# Generic subpoena template (works for all subpoena types)
SUBPOENA_TEMPLATE = {
    "name": "Subpoena Process",
    "steps": [
        {"step": 1, "action": "Prepare Subpoena", "forms_needed": ["Subpoena"], "docs_to_generate": ["cover_letter"], "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 15.00},
        {"step": 2, "action": "Serve Subpoena on Target", "forms_needed": [], "docs_to_generate": ["proof_of_service"], "wait_days": 0, "guardrail": "step_1_complete", "cost_type": "service_fee", "estimated_cost": 50.00},
        {"step": 3, "action": "Wait — Compliance Period (14-30 days)", "forms_needed": [], "docs_to_generate": [], "wait_days": 21, "guardrail": "step_2_complete"},
        {"step": 4, "action": "Review Response / Enforce", "forms_needed": [], "docs_to_generate": [], "wait_days": 0, "guardrail": "step_3_wait_expired", "decision_point": True,
         "options": [{"id": "complied", "label": "Documents received"}, {"id": "noncompliant", "label": "Non-compliant — motion to compel"}, {"id": "partial", "label": "Partial response — follow up"}]},
    ]
}

# Property seizure via writ (generic for all property types)
PROPERTY_SEIZURE_TEMPLATE = {
    "name": "Property Seizure via Writ of Execution",
    "steps": [
        {"step": 1, "action": "File Writ of Execution", "forms_needed": ["Writ_Execution"], "docs_to_generate": ["cover_sheet"], "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 25.00},
        {"step": 2, "action": "Deliver Writ + Property Description to Sheriff", "forms_needed": [], "docs_to_generate": ["sheriff_levy_instructions", "property_description"], "wait_days": 0, "guardrail": "step_1_complete", "cost_type": "service_fee", "estimated_cost": 100.00},
        {"step": 3, "action": "Sheriff Attempts Seizure", "forms_needed": [], "docs_to_generate": [], "wait_days": 30, "guardrail": "step_2_complete"},
        {"step": 4, "action": "Review Results", "forms_needed": [], "docs_to_generate": [], "wait_days": 0, "guardrail": "step_3_wait_expired", "decision_point": True,
         "options": [{"id": "seized", "label": "Property seized — schedule sale"}, {"id": "exempt", "label": "Debtor claimed exemption"}, {"id": "not_found", "label": "Property not found"}]},
        {"step": 5, "action": "Sheriff's Sale (if property seized)", "forms_needed": [], "docs_to_generate": ["notice_of_sale", "publication_notice"], "wait_days": 21, "guardrail": "step_4_decision_made", "cost_type": "filing_fee", "estimated_cost": 50.00},
    ]
}

# UCC Filing
UCC_FILING_TEMPLATE = {
    "name": "UCC-1 Filing Against Business Assets",
    "steps": [
        {"step": 1, "action": "Prepare UCC-1 Financing Statement", "forms_needed": ["UCC1"], "docs_to_generate": ["cover_letter"], "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 20.00},
        {"step": 2, "action": "File with Secretary of State", "forms_needed": [], "docs_to_generate": [], "wait_days": 0, "guardrail": "step_1_complete"},
        {"step": 3, "action": "Confirm Filing — Lien Effective", "forms_needed": [], "docs_to_generate": [], "wait_days": 5, "guardrail": "step_2_complete"},
    ]
}

# Charging Order
CHARGING_ORDER_TEMPLATE = {
    "name": "Charging Order (LLC/Partnership Interest)",
    "steps": [
        {"step": 1, "action": "File Motion for Charging Order", "forms_needed": [], "docs_to_generate": ["motion_for_charging_order", "proposed_order", "cover_sheet"], "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 25.00},
        {"step": 2, "action": "Serve LLC/Partnership + Debtor", "forms_needed": [], "docs_to_generate": ["proof_of_service"], "wait_days": 0, "guardrail": "step_1_complete", "cost_type": "service_fee", "estimated_cost": 75.00},
        {"step": 3, "action": "Wait — Response Period", "forms_needed": [], "docs_to_generate": [], "wait_days": 21, "guardrail": "step_2_complete"},
        {"step": 4, "action": "Hearing on Charging Order", "forms_needed": [], "docs_to_generate": [], "wait_days": 0, "guardrail": "step_3_wait_expired", "decision_point": True,
         "options": [{"id": "granted", "label": "Charging order granted"}, {"id": "denied", "label": "Denied"}, {"id": "modified", "label": "Modified terms"}]},
    ]
}

# Till Tap / Keeper Levy
TILL_TAP_TEMPLATE = {
    "name": "Till Tap / On-Site Cash Seizure",
    "steps": [
        {"step": 1, "action": "File Writ of Execution", "forms_needed": ["Writ_Execution"], "docs_to_generate": ["cover_sheet"], "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 25.00},
        {"step": 2, "action": "Arrange Sheriff Till Tap", "description": "Sheriff enters business during operating hours and seizes cash from register.", "forms_needed": [], "docs_to_generate": ["sheriff_levy_instructions"], "wait_days": 0, "guardrail": "step_1_complete", "cost_type": "service_fee", "estimated_cost": 150.00},
        {"step": 3, "action": "Sheriff Conducts Till Tap", "forms_needed": [], "docs_to_generate": [], "wait_days": 1, "guardrail": "step_2_complete"},
        {"step": 4, "action": "Record Collected Amount", "forms_needed": [], "docs_to_generate": [], "wait_days": 0, "guardrail": "step_3_wait_expired"},
    ]
}

KEEPER_LEVY_TEMPLATE = {
    "name": "Keeper Levy (Extended On-Site Revenue Capture)",
    "steps": [
        {"step": 1, "action": "File Writ of Execution + Keeper Order Request", "forms_needed": ["Writ_Execution"], "docs_to_generate": ["keeper_order_motion", "cover_sheet"], "wait_days": 0, "guardrail": None, "cost_type": "filing_fee", "estimated_cost": 25.00},
        {"step": 2, "action": "Obtain Keeper Order from Court", "forms_needed": [], "docs_to_generate": [], "wait_days": 0, "guardrail": "step_1_complete"},
        {"step": 3, "action": "Sheriff Places Keeper at Business", "description": "Sheriff or appointed keeper remains on premises collecting revenue for specified period.", "forms_needed": [], "docs_to_generate": ["sheriff_levy_instructions"], "wait_days": 0, "guardrail": "step_2_complete", "cost_type": "service_fee", "estimated_cost": 500.00},
        {"step": 4, "action": "Keeper Period (typically 1-5 days)", "forms_needed": [], "docs_to_generate": [], "wait_days": 5, "guardrail": "step_3_complete"},
        {"step": 5, "action": "Record Total Collected", "forms_needed": [], "docs_to_generate": [], "wait_days": 0, "guardrail": "step_4_wait_expired"},
    ]
}

# Settlement / Compliance negotiation
SETTLEMENT_TEMPLATE = {
    "name": "Settlement / Compliance Negotiation",
    "steps": [
        {"step": 1, "action": "Send Settlement/Payment Plan Offer", "forms_needed": [], "docs_to_generate": ["settlement_offer_letter"], "wait_days": 0, "guardrail": None},
        {"step": 2, "action": "Wait — Response Period (14 days)", "forms_needed": [], "docs_to_generate": [], "wait_days": 14, "guardrail": "step_1_complete"},
        {"step": 3, "action": "Review Response", "forms_needed": [], "docs_to_generate": [], "wait_days": 0, "guardrail": "step_2_wait_expired", "decision_point": True,
         "options": [{"id": "accepted", "label": "Debtor accepted terms"}, {"id": "counter", "label": "Counter-offer received"}, {"id": "no_response", "label": "No response — escalate enforcement"}]},
        {"step": 4, "action": "Execute Agreement (if accepted)", "forms_needed": [], "docs_to_generate": ["compliance_agreement", "payment_plan"], "wait_days": 0, "guardrail": "step_3_decision_made"},
    ]
}
