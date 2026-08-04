# Rolodex System - Standard Operating Procedure (SOP)

**Effective Date:** 2025-01-17  
**Document Version:** 1.0  
**Department:** Operations & Enforcement  
**Audience:** All Staff

---

## 1. Purpose

The **Rolodex** is the central intelligence database for all external entities involved in judgment enforcement:

- **Employers**
- **Banks**
- **Courts**
- **Sheriffs / Civil Divisions**
- **Process Servers**
- **Agencies** (e.g., skip tracers)
- **Any other organizations** connected to cases, assets, enforcement actions, or documents

This system removes repetitive data entry, ensures data consistency, enables pre-populated documents, and supports automated workflows.

---

## 2. What the Rolodex Does

### a) Stores Verified Contact Data
Each organization has:
- Legal name / display name
- Contact methods (address, phone, fax, email, portal)
- Jurisdiction (state/county/city)
- Departments (HR, payroll, civil division, etc.)
- People (optional)
- Tags ("requires cover sheet", "portal available", etc.)

### b) Auto-Populates Enforcement Documents
Document generator uses Rolodex data to fill:
- Employer payroll address
- Bank levy address/fax
- Sheriff civil division info
- Court filing details
- Process server info for service documents

### c) Automatically Links Organizations to Operational Events
The system automatically links orgs through:
- **Case**: employer_of, court_of_record, sheriff_for, bank_for
- **Asset discovery**: employer_of, bank_for
- **Enforcement actions**: sheriff_for
- **Document service**: served_by

All links stored in `rolodex_org_roles`.

### d) Maintains Ongoing Data Quality
Includes:
- Bulk mark-as-verified
- Bulk tag add/remove
- Auto-tag "needs re-verification"
- Weekly reverification sweep
- Activity log of sweep runs

---

## 3. How Staff Should Use It

### A. When Creating a Case

#### Step 1 — Use Autocomplete
- Type employer name → select from Rolodex
- Type court name → select from Rolodex
- Type sheriff → select
- Type bank → select
- **If it's not found** → click "Create New"

#### Step 2 — The System Auto-Fills
- Addresses
- Phones / faxes
- Portal URLs
- EIN (if stored)
- Clerk / civil division contact

#### Step 3 — The System Auto-Links
When the case is saved:
- `employer_of`
- `court_of_record`
- `sheriff_for`
- `bank_for`

**You do NOT need to manually create these links.**

---

### B. Asset Discovery Workflow

When `assetType` = employment or bank:
1. Select employer/bank via autocomplete
2. Save asset
3. System auto-links `employer_of` or `bank_for`

---

### C. Enforcement Actions

When creating an enforcement action:
1. Use Sheriff Autocomplete
2. System binds `sheriff_for` → enforcement_action
3. No manual linking needed

---

### D. Process Server Assignment

1. Use Process Server Autocomplete
2. System links: document → `served_by`

---

### E. Managing Rolodex Data

#### Add an Organization
Use:
- **Quick Add Dialog** (when inside a workflow)
- **Rolodex Manager** (admin area)

#### Edit an Organization
1. Open **Rolodex Manager**
2. Click an org
3. Update contact methods, people, departments, tags

#### Mark Verified
Use **BulkMarkVerifiedBar**:
- Choose contact type
- Choose primary/all
- Stale-only (recommended)
- Apply to all filtered orgs

#### Tag Management
Use **TagEditor** on org profile to:
- Add labels (portal available, requires cover sheet, eFile enabled)
- Remove labels

**Bulk tag tools:**
- Bulk Add Tags
- Bulk Remove Tags

---

### F. Data Quality Automation

#### Weekly Sweep
System:
- Tags orgs "needs re-verification" when no verification ≥ 365 days
- Removes tag when verified again

#### Run Sweep Now
Admins can trigger manually:
- Helps confirm system is working
- Helps after imports or major changes

#### Review Sweep History
Shows:
- When sweeps ran
- Counts of added/removed tags
- Duration & performance
- State breakdown
- Trigger type (cron or manual)
- Error logs

**This is your audit trail.**

---

## 4. How Often Staff Should Use This

| Frequency | Action |
|-----------|--------|
| **Daily** | Use autocomplete when filing cases, assets, enforcement |
| **Weekly** | Check Recent Sweep History |
| **Weekly** | Bulk verify (if work queue demands it) |
| **Monthly** | Review Rolodex entries for duplicates & cleanup |
| **Quarterly** | Ensure court/sheriff contact data is current |

---

## 5. What This System Replaces

This eliminates:
- ❌ Copy/paste court addresses
- ❌ Copy/paste sheriff fax numbers
- ❌ Searching for payroll info every time
- ❌ Manual linking of employer/bank/sheriff
- ❌ Maintaining separate spreadsheets
- ❌ Re-verifying hundreds of contact numbers manually
- ❌ Having out-of-date levy/fax addresses in documents
- ❌ Guessing whether a portal exists or not

---

## 6. What This System Guarantees

- ✅ Auto-cleaned contact data
- ✅ Court & sheriff addresses always accessible
- ✅ Faster template generation
- ✅ Fewer filing errors
- ✅ Higher data quality over time
- ✅ Fully auditable changes
- ✅ Dramatically faster workflows for staff
- ✅ Consistent enforcement packets and writs
- ✅ Automated compliance & verification cycles

---

## 7. Accessing the Rolodex

### For Administrators
1. Log in to the admin dashboard
2. In the left sidebar under **"Operations & Enforcement"**, click **"Rolodex Manager"**
3. **URL**: `/admin/rolodex-manager`

### For Staff During Case Workflow
- Autocomplete fields will appear automatically when you:
  - Create a new case
  - Add an asset
  - Create an enforcement action
  - Assign a process server

---

## 8. Smart Lists (Quick Filters)

The Rolodex Manager includes preset filters called **Smart Lists**:

| Smart List | Purpose |
|------------|---------|
| **Custom Filters** | Empty state for manual selection |
| **Courts — eFile Enabled** | Shows courts that accept electronic filing |
| **Employers — Payroll Portal** | Shows employers with online payroll portals |
| **Banks — Requires Cover Sheet** | Shows banks that require cover sheets for levies |
| **Any — Needs Re-verification** | Shows all orgs that haven't been verified in 365+ days |

**How to use:**
1. Open Rolodex Manager
2. Click a Smart List button
3. Results automatically filter
4. Perform bulk actions if needed

---

## 9. Bulk Actions Reference

### Bulk Mark Verified
- **Purpose**: Mark contact methods as verified in bulk
- **Use When**: After calling multiple employers/banks/courts to confirm info
- **Options**:
  - Filter by method type (address, phone, email, fax, portal)
  - Primary only or all methods
  - Stale only (recommended - only marks methods not verified in 365+ days)

### Bulk Add Tags
- **Purpose**: Apply tags to multiple orgs at once
- **Use When**: You need to mark multiple orgs with a common attribute
- **Example**: Tag 50 employers as "portal available" after confirming they have portals

### Bulk Remove Tags
- **Purpose**: Remove tags from multiple orgs at once
- **Use When**: A tag is no longer applicable (e.g., court disables eFile)

### Reverification Sweep
- **Purpose**: Automatically tag orgs needing re-verification (365+ days since last verification)
- **Trigger**: Runs weekly via cron, or manually via "Run Sweep Now" button
- **Result**: Adds "needs re-verification" tag to stale orgs

---

## 10. Data Quality Best Practices

### When Adding New Organizations
- ✅ **Always check if org already exists** before creating new entry
- ✅ Use full legal name (not abbreviations)
- ✅ Enter complete address including suite/floor/unit
- ✅ Mark one contact method as "primary"
- ✅ Add relevant tags (portal, cover sheet, eFile, etc.)
- ✅ Set verification date to today

### When Updating Contact Info
- ✅ Mark old contact method as NOT primary
- ✅ Add new contact method and mark as primary
- ✅ Do NOT delete old methods (audit trail)
- ✅ Add note explaining change (if significant)

### When Verifying Contact Info
- ✅ Mark verification date after confirming info is current
- ✅ Use "Bulk Mark Verified" after calling multiple orgs
- ✅ Set verification source (e.g., "phone call", "website", "mail confirmation")

---

## 11. Common Workflows

### Workflow 1: New Employer Discovered
1. During case submission, type employer name
2. If not found, click "Create New"
3. Enter:
   - Legal name
   - Address (payroll dept if known)
   - Phone
   - EIN (if available)
4. Add tag "portal available" if applicable
5. Mark as verified
6. Save
7. System auto-links to case

### Workflow 2: Court Info Changed
1. Open Rolodex Manager
2. Search for court name
3. Click court to open profile
4. Go to "Contact Methods" tab
5. Mark old address as NOT primary
6. Click "+ Add Contact Method"
7. Enter new address, mark as primary
8. Set verification date to today
9. Save
10. All future documents will use new address

### Workflow 3: Quarterly Data Cleanup
1. Open Rolodex Manager
2. Click "Any — Needs Re-verification" smart list
3. Review orgs needing reverification
4. Call each org to confirm contact info
5. Use "Bulk Mark Verified" for confirmed orgs
6. Update any changed info
7. Tag removed automatically on next sweep

---

## 12. Staff Summary (TL;DR)

1. **Always use autocomplete.**
2. **Never re-type known data.**
3. **Always verify when speaking to someone.**
4. **Use tags to describe special rules.**
5. **Bulk update weekly or as needed.**
6. **Check sweep history to confirm automation is running.**

---

## 13. Troubleshooting

### Q: Autocomplete not showing org I just created
**A**: Refresh the page. Autocomplete caches results for performance.

### Q: Bulk action not applying to all orgs
**A**: Check your filters. Bulk actions only apply to currently filtered results.

### Q: Sweep not running automatically
**A**: Check "Recent Sweep History". If no runs in past 7 days, contact admin.

### Q: Can't edit org info
**A**: Ensure you have `admin` or `staff` role. Creditors cannot edit Rolodex.

### Q: Duplicate orgs appearing
**A**: Contact admin to merge duplicates. Do not create another entry.

---

## 14. Training & Support

### Initial Training
- All new staff receive 30-minute Rolodex orientation
- Covers: autocomplete, bulk actions, data quality standards

### Ongoing Support
- Questions: Contact system administrator
- Bug reports: Submit via admin dashboard
- Feature requests: Quarterly review meetings

---

## 15. Compliance & Security

### Data Privacy
- Rolodex data is **internal only**
- Never share org contact info with unauthorized parties
- All data access logged in audit trail

### Data Retention
- Contact methods: Retained indefinitely (audit trail)
- Sweep logs: Retained 2 years
- Deleted orgs: Soft delete only (can be restored)

### Access Control
- **Admin**: Full read/write access
- **Staff**: Read access, limited write (verification, tags)
- **Creditors**: No direct access (autocomplete only)

---

## 16. Key Metrics

Track these monthly:
- **Data Quality Score**: Average across all orgs (target: 70+)
- **Verification Rate**: % of orgs verified within 365 days (target: 85%+)
- **Duplicate Rate**: % of orgs with potential duplicates (target: <5%)
- **Sweep Completion**: % of sweeps completed without errors (target: 100%)

---

## 17. Version History

| Version | Date | Changes | Author |
|---------|------|---------|--------|
| 1.0 | 2025-01-17 | Initial SOP creation | System Admin |

---

**Questions?** Contact your system administrator.

**Document Owner:** Operations Manager  
**Review Cycle:** Quarterly  
**Next Review:** 2025-04-17
