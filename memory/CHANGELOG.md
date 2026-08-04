# CHANGELOG — GLRS Enforcement Platform

## 2026-02-13 — Session 2

### System Architecture Audit Corrections (Iteration 21)
- **FIX #1**: Classified all 79/79 enforcement methods into variation tiers (was 65/79)
  - 14 discovery/subpoena methods added to `universal_core`
  - 1 income method (`settlement_proceeds_intercept`) added to `universal_high_variation`
- **FIX #2**: Added `user_id` and `triggered_by` fields to compliance gate and audit logs
  - Every audit entry now tracks who/what triggered the check
  - System version bumped to SCG-2.1
- **FIX #3**: Created enforcement validation endpoint (`/validate-enforcement-action`)
  - Returns 32-char approval token (24hr expiry) for APPROVED actions
  - Returns `approved: false` with no token for BLOCKED actions
  - Frontend should require token before creating enforcement_actions in Supabase
- **FIX #4**: Created per-case cost query endpoint (`/costs/by-case/{case_id}`)
- **FIX #5**: Added state compliance rules for writ_of_execution, personal_property_levy, forced_sale, judgment_lien_real_property (all 5 states)
  - Total methods with state rules: 11 (was 7)
- **FIX #6**: Completed method ratings for all 79/79 methods (was 19/79)
- **FIX #7**: Moved audit log to MongoDB (primary, append-only) with JSON file backup
  - Audit endpoint returns `source: "mongodb"` when reading from DB
- **FIX #8**: Added SSN masking in unified profile API responses
  - SSN values returned as `***-**-XXXX` with `masked: true` flag
  - Partial account numbers masked as `****XXXX`
- **FIX #9**: Fixed boolean field propagation
  - `has_bankruptcy_filing: false` → `bankruptcy_history: "no"` (was omitted)
  - `is_military_service_member: false` → `military_status: "none"` (was omitted)
  - Fixed enforcement readiness 0% bug for cases with all required data

### Intelligence Bridge (Iterations 18-20)
- Created unified profile builder merging 5 data sources with priority hierarchy
- Created gap analysis engine (OSINT → third-party → court discovery)
- Created GapAnalysisPanel component for Intelligence tab
- 6 enforcement unlock paths: income, banking, property, business, asset, administrative

### State Compliance Gate v2.0 (Iteration 17)
- SCG-1 through SCG-7 checks implemented
- Exemption calculation engine for all 5 states
- Judgment timeline validator
- Variation tier system (4 tiers)
- State strategy weights for recommender
- Audit logging for every compliance check

### Data Model v2
- 94 enforcement fields + 71 OSINT fields
- 4 intake layers, 6 unlock paths
- Third-party service coverage mapping (Tracers, LexisNexis, Work Number)

### Frontend Updates
- Creditor intake form: new fields (safe deposit, crypto, child support, etc.)
- Batch CSV template: 14 new columns
- Enforcement tab: compliance gate + strategy engine wired
- Enforcement readiness card: 6 unlock paths displayed
- Root URL redirect to GLRS site
