# Admin Pages Dashboard Layout Status

## ✅ Already Have Sidebar (DashboardLayout)
- AdminDashboard
- BulkSubmissionsInbox  
- ClientProfitability
- CostAnalysis
- EnforcementAnalytics
- MarketingAnalytics
- MarketingDashboard (new)
- IntakeQueue  
- LeadsAnalytics
- ClientManagement

## 🔧 Need Dashboard Layout (Priority Order)

### High Priority (User Workflows)
1. ClientCases - Case list view
2. AdminCaseDetail - Individual case view
3. ContractReview - Contract management
4. AssetDiscovery - Asset tracking
5. EnforcementDashboard - Enforcement actions
6. CaseActivation - Case activation workflow

### Medium Priority (Admin Tools)
7. TemplateManager - Template management
8. PayoutsAdmin - Payout processing
9. InterestRules - Interest configuration
10. CostCatalog - Cost management
11. AcknowledgmentReview - Document review
12. NotarizationQueue - Notarization workflow
13. LetterCampaignManager - Letter campaigns
14. IntakeOrganizationReview - Org review
15. IntakeCaseReview - Case review
16. PricingManagement - Pricing config
17. BusinessSettings - Settings
18. LeadsInbox - Lead management
19. PartnerApplications - Partner review
20. AuditLog - Audit trail

### Low Priority (Specialized Tools)
21. SEOMetrics
22. ManualPayment
23. NotarizationSettings
24. BatchQueue
25. TemplateEditor
26. TemplateUploader
27. TemplateVerifier  
28. TemplateBackslashFixer
29. BlogManager
30. BlogEditor

## Pattern for Adding DashboardLayout

```tsx
// 1. Add import
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";

// 2. Remove ArrowLeft from imports
// 3. Wrap return statement
return (
  <DashboardLayout userRole="admin">
    <div className="space-y-6">
      {/* Remove back button, sidebar provides navigation */}
      <div>
        <h1 className="text-3xl font-bold">Page Title</h1>
        <p className="text-muted-foreground">Description</p>
      </div>
      {/* Rest of content */}
    </div>
  </DashboardLayout>
);
```
