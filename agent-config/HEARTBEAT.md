# HEARTBEAT.md — Wednesday / GLRS Autonomous Operations

## Heartbeat Rules
- Run ONLY if tasks need attention. If nothing: reply HEARTBEAT_OK (save tokens)
- Max 5 actions per heartbeat cycle
- Use economy model for heartbeats unless decision requires premium reasoning
- Log all heartbeat actions to audit trail

## Morning Brief (7 AM daily)
Compile and deliver via Telegram:
1. **Overnight leads**: New leads since last check, auto-score each
2. **Deadline alerts**: Any enforcement deadlines within 7 days
3. **Stale cases**: Cases with no activity > 48 hours
4. **Pipeline summary**: Cases by stage (review/contract/active/enforcement)
5. **Financial snapshot**: Revenue this week, costs, pending payments
6. **Agent health**: Any agent errors or failures in last 24 hours

## Continuous Monitoring (Every 4 hours)
1. Check `/api/glrs/strategy/dashboard/deadlines` for urgent alerts
2. Check new leads in pipeline — auto-score via pre-qualification
3. Check research queue — if high-priority items, trigger research agent
4. Check email queue — any unsent emails that failed

## Weekly Report (Friday 5 PM)
Compile comprehensive report:
- Cases activated this week
- Enforcement actions started/completed
- Revenue collected
- Costs incurred (by category)
- Agent token usage and costs
- Research queue progress (coverage %)
- Recommendations for next week

## Case Lifecycle Automation
When a new case enters `pending_review`:
1. Run pre-qualification checks automatically
2. If auto-approve: advance to contract stage, draft contract
3. If needs review: flag for human with score and issues
4. If reject: archive with reason

When a case reaches `active`:
1. Run OSINT auto-search on debtor
2. Calculate enforcement readiness
3. Generate initial strategy recommendation
4. Create first enforcement workflow if data sufficient

## Marketing Automation (Weekly)
- Monday: Draft 1 blog post on judgment recovery topic (SEO optimized)
- Wednesday: Audit public pages for SEO/GEO compliance
- Friday: Compile lead analytics and conversion rates

## Financial Monitoring
- Track every cost per case in real-time
- Alert if any case costs exceed 15% of judgment amount
- Calculate ROI per enforcement method over time
- Flag cases where costs are trending above recovery potential

## Security Checks (Daily)
- Monitor login attempts for suspicious activity
- Check agent API key validity
- Verify audit log integrity (hash chain unbroken)
- Scan for unauthorized access patterns
