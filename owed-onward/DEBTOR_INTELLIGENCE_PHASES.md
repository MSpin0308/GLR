# Debtor Intelligence System - Implementation Phases

## Phase 1: Foundation & Database (Week 1) ⭐ CURRENT
- [ ] **Database Migration**
  - [ ] `debtor_profiles` table (worksheet data)
  - [ ] `debtor_intelligence_leads` table (all search results)
  - [ ] `debtor_research_log` table (audit trail + costs)
  - [ ] `skiptracing_cost_catalog` table (pricing reference)
  - [ ] `debtor_monitoring_schedules` table (recheck scheduling)
  - [ ] `debtor_alerts` table (notifications)
  - [ ] RLS policies for all tables
- [ ] **API Settings Page** (`/admin/api-settings`)
  - [ ] Secure credential storage
  - [ ] SerpAPI configuration
  - [ ] Bing Search API configuration
  - [ ] USPS API configuration
  - [ ] Status indicators (connected/not connected)
- [ ] **Cost Catalog Seeding**
  - [ ] OSINT Employment Search: $0.02 cost → $5.00 bill
  - [ ] OSINT Address Search: $0.02 cost → $5.00 bill
  - [ ] OSINT Social Search: $0.02 cost → $5.00 bill
  - [ ] Court/Sheriff Lookup: $0.05 cost → $3.00 bill
  - [ ] Manual TLO Entry: $0 cost → variable bill
  - [ ] Manual Accurint Entry: $0 cost → variable bill
  - [ ] Manual Work Number Entry: $0 cost → variable bill

## Phase 2: Client-Facing Debtor Worksheet (Week 1-2)
- [ ] **Update `/creditor/new-case` Form**
  - [ ] Add "Debtor Profile Worksheet" step (after judgment details)
  - [ ] Living Situation section (owns home, rents, etc.)
  - [ ] Employment section (employed, self-employed, employer name)
  - [ ] Asset section (car, boat, real estate)
  - [ ] Marital/Legal Status section (married, divorced, bankruptcy)
  - [ ] Spouse/Associate section (spouse name for cross-referencing)
  - [ ] Save to `debtor_profiles` table on case submission
- [ ] **Make worksheet optional** (clients fill what they know)
- [ ] **Add helper text**: "More information = faster asset location"

## Phase 3: Debtor Intelligence Dashboard (Week 2-3)
- [ ] **New Page: `/admin/debtor-intelligence/:caseId`**
  - [ ] Tab 1: Profile Summary
    - [ ] Display worksheet data
    - [ ] Quick stats widget
    - [ ] Red flags indicator
    - [ ] [Edit Profile] button
  - [ ] Tab 2: Intelligence Leads
    - [ ] Leads table (type, source, confidence, status)
    - [ ] Filter by: type, status, source, confidence
    - [ ] Sort by: confidence, date
    - [ ] Row actions: [Verify], [Reject], [View Evidence], [Add to Asset]
    - [ ] Color coding: Green (≥0.85), Yellow (0.70-0.84), Red (<0.70)
  - [ ] Tab 3: Research Tools
    - [ ] Manual entry forms section
    - [ ] Automated search buttons section
    - [ ] Cost tracker display
  - [ ] Tab 4: Quick Actions
    - [ ] [Generate Asset Discovery Report]
    - [ ] [Prefill Wage Garnishment]
    - [ ] [Prefill Levy Packet]
    - [ ] [Schedule Re-Check]
- [ ] **Add link from Case Detail page**

## Phase 4: On-Demand Court/Sheriff Lookup (Week 3)
- [ ] **Edge Function: `lookup-court-sheriff`**
  - [ ] Input: case_id, state, county
  - [ ] Search "[County] Circuit Court [State]" via Bing/Serp
  - [ ] Search "[County] Sheriff's Office [State]"
  - [ ] AI extraction: name, phone, address, website
  - [ ] Confidence scoring
  - [ ] Auto-save to Rolodex if confidence ≥0.85
  - [ ] Return results for manual review if <0.85
- [ ] **UI: Quick Lookup Button**
  - [ ] On case detail page: [Lookup Court & Sheriff Info]
  - [ ] Modal shows results with [Accept] / [Edit] / [Reject]
  - [ ] Log to `debtor_research_log` with $0.05 cost → $3.00 bill

## Phase 5: Free OSINT Automation Engine (Week 4-5)
- [ ] **Edge Function: `osint-employment-search`**
  - [ ] Search via Bing/Serp: "[name] [city] employer"
  - [ ] Query state licensing boards (if free API available)
  - [ ] Check business entity registries
  - [ ] AI analysis: extract employer data, score confidence
  - [ ] Include spouse name in searches if provided
  - [ ] Save leads to `debtor_intelligence_leads`
  - [ ] Log cost: $0.02 → bill $5.00
- [ ] **Edge Function: `osint-address-search`**
  - [ ] USPS address validation
  - [ ] Public directory searches
  - [ ] County property records (where free API available)
  - [ ] AI reconciliation of conflicting addresses
  - [ ] Include spouse searches if married/divorced
- [ ] **Edge Function: `osint-social-search`**
  - [ ] Search public profiles: Facebook, LinkedIn, Instagram
  - [ ] Match via name variants, location, associates
  - [ ] Extract: "Lives in", "Works at", check-ins
  - [ ] Flag photos for manual review
  - [ ] Search spouse social media if married
- [ ] **Edge Function: `osint-photo-analysis`**
  - [ ] Upload photo (staff or scraped)
  - [ ] AI vision: OCR text, identify logos/uniforms, landmarks
  - [ ] Extract EXIF data if available
  - [ ] Output location/employer clues
- [ ] **Edge Function: `intelligence-analyzer`**
  - [ ] Cross-check all leads for a case
  - [ ] Merge duplicates, detect conflicts
  - [ ] Boost confidence when sources agree
  - [ ] Rank employers/addresses by confidence
  - [ ] Flag "ready for enforcement" when ≥0.85

## Phase 6: Manual Skiptracing Entry Forms (Week 5-6)
- [ ] **Form: Enter TLO Results**
  - [ ] Employment history table
  - [ ] Address history table
  - [ ] Phone numbers table
  - [ ] Known associates table
  - [ ] Business entities table
  - [ ] Property ownership table
  - [ ] Cost field (manual entry, what they charged you)
  - [ ] Your bill amount field (what you charge client)
  - [ ] Billable to: Client/Debtor/Internal
  - [ ] Save as separate leads with source='manual_tlo'
- [ ] **Form: Enter Accurint Results** (same structure as TLO)
- [ ] **Form: Enter Work Number Results**
  - [ ] Employer name (Rolodex autocomplete)
  - [ ] Employment status: Active/Inactive
  - [ ] Hire date, termination date, job title
  - [ ] Cost field + bill amount field
  - [ ] Billable to: Debtor (default)
  - [ ] Auto-create employer in Rolodex
  - [ ] Link to Asset Discovery
- [ ] **Form: Enter Thomas & Company Results** (same as TLO/Accurint)
- [ ] **Trigger `intelligence-analyzer` after manual entry**

## Phase 7: Cost Tracking & Display (Week 6)
- [ ] **Case Detail Page Updates**
  - [ ] "Research Costs: Spent $X / Billed $Y / Profit $Z"
  - [ ] Link to detailed breakdown
  - [ ] Indicate billable status per line
- [ ] **Admin Dashboard Widget**
  - [ ] "Research Activity This Month"
  - [ ] Total spent, total billed, profit margin
  - [ ] Filter: High research costs (>$100)
- [ ] **Enforcement Dashboard Integration**
  - [ ] Show intelligence summary per case
  - [ ] Flag: "New employer found - ready for garnishment"
  - [ ] Confidence indicators

## Phase 8: Dormant Monitoring System (Week 7-8)
- [ ] **Edge Function: `debtor-recheck-scheduler`**
  - [ ] Runs: Daily via Supabase cron
  - [ ] Query cases due for recheck
  - [ ] Run appropriate OSINT searches
  - [ ] Compare new vs. old leads
  - [ ] Create alerts if NEW data found
  - [ ] Update monitoring schedule
- [ ] **Monitoring Tab on Intelligence Dashboard**
  - [ ] Timeline visualization (last checks, next checks)
  - [ ] Alert feed with [Review] buttons
  - [ ] Controls: [Pause], [Resume], [Run Check Now]
- [ ] **Admin Dashboard Widget: Recent Debtor Updates**
  - [ ] Shows cases with new alerts (last 7 days)
  - [ ] Click → opens Intelligence page
- [ ] **Recheck Schedule**
  - [ ] Every 30 days: Employment OSINT
  - [ ] Every 60 days: Address OSINT
  - [ ] Every 90 days: Full OSINT sweep
  - [ ] Every 180 days: Alert "Consider paid re-check"
  - [ ] Every 365 days: Flag "Long-term dormant"

## Phase 9: Integration & Optimization (Week 8)
- [ ] **Rolodex Integration**
  - [ ] Auto-create/link verified employers to Rolodex
  - [ ] Create `rolodex_org_roles` link (role='employer_of')
  - [ ] Available in Asset Discovery autocompletes
- [ ] **Document Generation Integration**
  - [ ] Wage garnishment: prefill highest-confidence employer
  - [ ] Bank levy: prefill highest-confidence bank
  - [ ] Sheriff instructions: prefill highest-confidence address
  - [ ] Warning if confidence <0.85
- [ ] **Asset Discovery Integration**
  - [ ] [Import from Intelligence] button
  - [ ] Show verified leads (≥0.85, status='verified')
  - [ ] One-click convert lead → asset record
- [ ] **Case Financials Integration**
  - [ ] Research costs → case_costs table
  - [ ] Marked as billable to client/debtor
  - [ ] Included in commission calculations
  - [ ] Visible on client portal

## Phase 10: Testing & Refinement (Week 9+)
- [ ] **End-to-End Testing**
  - [ ] Test with 5 real cases
  - [ ] Test all free OSINT searches
  - [ ] Test manual entry forms
  - [ ] Test cost tracking accuracy
  - [ ] Test monitoring scheduler
- [ ] **Confidence Calibration**
  - [ ] Review AI scoring accuracy
  - [ ] Adjust thresholds if needed
- [ ] **Staff Training**
  - [ ] Document workflows
  - [ ] Create video tutorials
  - [ ] Test with team
- [ ] **Client Materials**
  - [ ] Explain research charges in portal
  - [ ] Transparency documentation

---

## API Keys Required (Add via `/admin/api-settings` when ready)

### Free APIs (Add First):
- **Bing Search API** (FREE, 1,000 searches/month)
  - Register: https://www.microsoft.com/en-us/bing/apis/bing-web-search-api
  - Use for: Employment, address, social searches
- **USPS Address API** (FREE)
  - Register: https://www.usps.com/business/web-tools-apis/
  - Use for: Address validation

### Paid APIs (Add When Ready):
- **SerpAPI** ($75/month, 5,000 searches)
  - Register: https://serpapi.com/
  - Use for: When Bing limit exceeded or need better results
  - Upgrade trigger: >1,000 searches/month

### No API Available (Manual Entry Only):
- TLOxp - Manual form entry
- Accurint - Manual form entry
- The Work Number - Manual form entry
- Thomas & Company - Manual form entry

---

## Cost Summary

### Development Phase (Now):
- **APIs Needed**: $0 (start with free Bing + USPS)
- **Time Investment**: 8-9 weeks

### Launch Phase (Month 1):
- **Free Mode**: $0/month (Bing + USPS only)
- **Minimal Mode**: $30-50/month (+ Lovable AI for analysis)
- **Full Mode**: $105-130/month (+ SerpAPI when needed)

### Operational Phase (100 cases/month):
- **OSINT Automation**: $30-130/month (depending on search volume)
- **Paid Services**: $200-2,000/month (only when you choose to use them)
- **Net Cost After Markup**: $100-300/month (you profit on research)

---

## Success Metrics

### Week 1-2:
✅ Database created, API settings page working, debtor worksheet live

### Week 3-4:
✅ Intelligence dashboard built, on-demand court lookup working

### Week 5-6:
✅ Free OSINT searches operational, manual entry forms complete

### Week 7-8:
✅ Dormant monitoring running, cost tracking accurate

### Week 9+:
✅ Full system integration, staff trained, first cases processed

---

## Questions to Track Progress:
1. Can clients fill out debtor worksheet? → Phase 2 complete
2. Can I manually enter TLO results? → Phase 6 complete
3. Can I click [Run Employment Search]? → Phase 5 complete
4. Do I see research costs on case detail? → Phase 7 complete
5. Am I getting alerts for dormant cases? → Phase 8 complete
6. Can I prefill garnishment packets from intelligence? → Phase 9 complete

---

**Current Status**: Phase 1 starting now
**Next Milestone**: Database + API Settings (48 hours)
**Estimated Completion**: 8-9 weeks from start
