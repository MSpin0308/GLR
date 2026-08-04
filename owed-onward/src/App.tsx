import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppErrorBoundary } from "@/components/app/AppErrorBoundary";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useNavigate, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import Chatbot from "@/components/Chatbot";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import Auth from "./pages/Auth";
import ResetPassword from "./pages/ResetPassword";
import Unauthorized from "./pages/Unauthorized";
import ProtectedRoute from "./components/ProtectedRoute";
import CreditorDashboard from "./pages/creditor/CreditorDashboard";
import DebtorDashboard from "./pages/debtor/DebtorDashboard";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminAgentHub from "./pages/admin/AdminAgentHub";
import AdminAgentCosts from "./pages/admin/AdminAgentCosts";
import AgentAPIsPage from "./pages/admin/AgentAPIsPage";
import CronJobsPage from "./pages/admin/CronJobsPage";
import AdminSystemHealth from "./pages/admin/AdminSystemHealth";
import CommandCenter from "./pages/admin/CommandCenter";
import OperationsHub from "./pages/admin/OperationsHub";
import LeadsAnalytics from "./pages/admin/LeadsAnalytics";
import MarketingDashboard from "./pages/admin/MarketingDashboard";
import NewCase from "./pages/creditor/NewCase";
import BatchSubmission from "./pages/creditor/BatchSubmission";
import BatchHistory from "./pages/creditor/BatchHistory";
import BulkContractSigning from "./pages/creditor/BulkContractSigning";
import IntakeQueue from "./pages/admin/IntakeQueue";
import IntakeHub from "./pages/admin/IntakeHub";
import PartnerIntakeHub from "./pages/admin/PartnerIntakeHub";
import BatchQueue from "./pages/admin/BatchQueue";
import ClientManagement from "./pages/admin/ClientManagement";
import NewClientsQueue from "./pages/admin/NewClientsQueue";
import OnboardingPipeline from "./pages/admin/OnboardingPipeline";
import ArchivedClients from "./pages/admin/ArchivedClients";
import RejectedCases from "./pages/admin/RejectedCases";
import ClientDirectory from "./pages/admin/ClientDirectory";
import ClientCases from "./pages/admin/ClientCases";
import AdminCaseDetail from "./pages/admin/AdminCaseDetail";
import ContractReview from "./pages/admin/ContractReview";
import ContractSigning from "./pages/creditor/ContractSigning";
import Contracts from "./pages/creditor/Contracts";
import SignContract from "./pages/creditor/SignContract";
import SignSingleContract from "./pages/creditor/SignSingleContract";
import AcknowledgmentNotarization from "./pages/creditor/AcknowledgmentNotarization";
import AcknowledgmentSigning from "./pages/creditor/AcknowledgmentSigning";
import ContractAmendment from "./pages/creditor/ContractAmendment";
import OrganizationContractType from "./pages/creditor/OrganizationContractType";
import AcknowledgmentReview from "./pages/admin/AcknowledgmentReview";
import Payouts from "./pages/creditor/Payouts";
import MyCases from "./pages/creditor/MyCases";
import CaseDetail from "./pages/creditor/CaseDetail";
import Settings from "./pages/creditor/Settings";
import OrganizationSettings from "./pages/creditor/OrganizationSettings";
import InviteTeamMember from "./pages/creditor/InviteTeamMember";
import AcceptInvitation from "./pages/creditor/AcceptInvitation";
import ReferralDashboard from "./pages/creditor/ReferralDashboard";
import IndustryTools from "./pages/creditor/IndustryTools";
import PartnerManagement from "./pages/admin/PartnerManagement";
import PartnerAnalytics from "./pages/admin/PartnerAnalytics";
import PartnerContractReview from "./pages/admin/PartnerContractReview";
import NewPartnersQueue from "./pages/admin/NewPartnersQueue";
import PartnerCaseReview from "./pages/admin/PartnerCaseReview";
import PartnerOnboardingPipeline from "./pages/admin/PartnerOnboardingPipeline";
import VerifyCase from "./pages/debtor/VerifyCase";
import MakePayment from "./pages/debtor/MakePayment";
import DebtorPaymentHistory from "./pages/debtor/DebtorPaymentHistory";
import Calculator from "./pages/Calculator";
import InterestRules from "./pages/admin/InterestRules";
import CostCatalog from "./pages/admin/CostCatalog";
import CostsLedger from "./pages/admin/CostsLedger";
import PayoutsAdmin from "./pages/admin/PayoutsAdmin";
import AuditLog from "./pages/admin/AuditLog";
import SecurityCenter from "./pages/admin/SecurityCenter";
import ManualPayment from "./pages/admin/ManualPayment";
import PaymentCenter from "./pages/admin/PaymentCenter";
import PaymentDistribution from "./pages/admin/PaymentDistribution";
import TemplateManager from "./pages/admin/TemplateManager";
import TemplateBackslashFixer from "./pages/admin/TemplateBackslashFixer";
import TemplateUploader from "./pages/admin/TemplateUploader";
import TemplateVerifier from "./pages/admin/TemplateVerifier";
import TemplateFieldChecker from "./pages/admin/TemplateFieldChecker";
import TemplateEditor from "./pages/admin/TemplateEditor";
import AssetDiscovery from "./pages/admin/AssetDiscovery";
import EnforcementDashboard from "./pages/admin/EnforcementDashboard";
import LetterCampaignManager from "./pages/admin/LetterCampaignManager";
import NotarizationQueue from "./pages/admin/NotarizationQueue";
import NotarizationSettings from "./pages/admin/NotarizationSettings";
import CaseActivation from "./pages/admin/CaseActivation";
import IntakeOrganizationReview from "./pages/admin/IntakeOrganizationReview";
import IntakeCaseReview from "./pages/admin/IntakeCaseReview";
import PricingManagement from "./pages/admin/PricingManagement";
import BusinessSettings from "./pages/admin/BusinessSettings";
import RolodexManager from "./pages/admin/RolodexManager";
import RolodexOrganizationProfile from "./pages/admin/RolodexOrganizationProfile";
import APISettings from "./pages/admin/APISettings";
import DebtorIntelligence from "./pages/admin/DebtorIntelligence";
import MichiganJudgmentRecovery from "./pages/MichiganJudgmentRecovery";
import IndianaJudgmentRecovery from "./pages/IndianaJudgmentRecovery";
import IllinoisJudgmentRecovery from "./pages/IllinoisJudgmentRecovery";
import WisconsinJudgmentRecovery from "./pages/WisconsinJudgmentRecovery";
import MinnesotaJudgmentRecovery from "./pages/MinnesotaJudgmentRecovery";
import LandlordJudgmentRecovery from "./pages/LandlordJudgmentRecovery";
import SmallBusinessJudgmentRecovery from "./pages/SmallBusinessJudgmentRecovery";
import ContractorJudgmentRecovery from "./pages/ContractorJudgmentRecovery";
import MedicalJudgmentRecovery from "./pages/MedicalJudgmentRecovery";
import AttorneyJudgmentEnforcement from "./pages/AttorneyJudgmentEnforcement";
import IndividualJudgmentRecovery from "./pages/IndividualJudgmentRecovery";
import JudgmentInvestorRecovery from "./pages/JudgmentInvestorRecovery";
import LenderJudgmentRecovery from "./pages/LenderJudgmentRecovery";
import GovernmentJudgmentRecovery from "./pages/GovernmentJudgmentRecovery";
import IndustriesWeServe from "./pages/IndustriesWeServe";
import ServicesOverview from "./pages/ServicesOverview";
import HowItWorks from "./pages/HowItWorks";
import AboutUs from "./pages/AboutUs";
import ContactUs from "./pages/ContactUs";
import FAQ from "./pages/FAQ";
import SubmitYourCase from "./pages/SubmitYourCase";
import BulkCaseSubmission from "./pages/BulkCaseSubmission";
import BecomeAPartner from "./pages/BecomeAPartner";
import Sitemap from "./pages/Sitemap";
import Blog from "./pages/Blog";
import BlogPost from "./pages/BlogPost";
import BlogManager from "./pages/admin/BlogManager";
import SuccessStories from "./pages/SuccessStories";
import CaseQualifier from "./pages/CaseQualifier";
import RecoveryTools from "./pages/RecoveryTools";
import ResourceLibrary from "./pages/ResourceLibrary";
import BlogEditor from "./pages/admin/BlogEditor";
import SEOMetrics from "./pages/admin/SEOMetrics";
import LeadsInbox from "./pages/admin/LeadsInbox";
import BulkSubmissionsInbox from "./pages/admin/BulkSubmissionsInbox";
// PartnerApplications has been merged into IntakeHub
import CostAnalysis from "./pages/admin/CostAnalysis";
import EnforcementAnalytics from "./pages/admin/EnforcementAnalytics";
import ClientProfitability from "./pages/admin/ClientProfitability";
import MarketingAnalytics from "./pages/admin/MarketingAnalytics";
import DiscoveryDashboard from "./pages/admin/DiscoveryDashboard";
import ServiceStatusDashboard from "./pages/admin/ServiceStatusDashboard";
import EnforcementWorkflow from "./pages/admin/EnforcementWorkflow";
import RenewalTracker from "./pages/admin/RenewalTracker";
import EmailTemplates from "./pages/admin/EmailTemplates";
import DebtorUserManagement from "./pages/admin/DebtorUserManagement";
import BankruptcyCases from "./pages/admin/BankruptcyCases";
import DebtorConflicts from "./pages/admin/DebtorConflicts";
import EnforcementRulesManager from "./pages/admin/EnforcementRulesManager";
import EnforcementFormsManager from "./pages/admin/EnforcementFormsManager";
import EnforcementProcedures from "./pages/admin/EnforcementProcedures";
import SheriffDirectory from "./pages/admin/SheriffDirectory";
import ResearchQueuePage from "./pages/admin/ResearchQueuePage";
import PrivacyPolicy from "./pages/legal/PrivacyPolicy";
import TermsOfService from "./pages/legal/TermsOfService";
import CookiePolicy from "./pages/legal/CookiePolicy";
import DataProcessingAddendum from "./pages/legal/DataProcessingAddendum";
import RegulatoryCompliance from "./pages/legal/RegulatoryCompliance";
import Disclaimers from "./pages/legal/Disclaimers";
import InternalSOPs from "./pages/legal/InternalSOPs";

const queryClient = new QueryClient();

// Auth state manager component
const AuthStateManager = () => {
  const navigate = useNavigate();

  useEffect(() => {
    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        console.log('Auth state changed:', event, session?.user?.email);
        
        if (event === 'SIGNED_OUT') {
          navigate('/auth');
        } else if (event === 'SIGNED_IN' && session) {
          console.log('User signed in:', session.user.email);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [navigate]);

  return null;
};

function ScrollToTop() {
  const { pathname } = useLocation();
  
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

const App = () => (
  <AppErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter basename={import.meta.env.BASE_URL?.replace(/\/$/, '') || ''}>
          <ScrollToTop />
          <AuthStateManager />
          <Chatbot />
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/calculator" element={<Calculator />} />
            <Route path="/recovery-tools" element={<RecoveryTools />} />
            <Route path="/unauthorized" element={<Unauthorized />} />
            <Route path="/industries-we-serve" element={<IndustriesWeServe />} />
            <Route path="/services-overview" element={<ServicesOverview />} />
            <Route path="/how-it-works" element={<HowItWorks />} />
            <Route path="/about-us" element={<AboutUs />} />
            <Route path="/contact-us" element={<ContactUs />} />
            <Route path="/faq" element={<FAQ />} />
            <Route path="/submit-your-case" element={<SubmitYourCase />} />
            <Route path="/bulk-case-submission" element={<BulkCaseSubmission />} />
            <Route path="/become-a-partner" element={<BecomeAPartner />} />
            <Route path="/sitemap" element={<Sitemap />} />
            <Route path="/success-stories" element={<SuccessStories />} />
            <Route path="/case-qualifier" element={<CaseQualifier />} />
            <Route path="/resource-library" element={<ResourceLibrary />} />
            <Route path="/blog" element={<Blog />} />
            <Route path="/blog/:slug" element={<BlogPost />} />

            {/* State-Specific Landing Pages */}
            <Route path="/michigan-judgment-recovery" element={<MichiganJudgmentRecovery />} />
            <Route path="/indiana-judgment-recovery" element={<IndianaJudgmentRecovery />} />
            <Route path="/illinois-judgment-recovery" element={<IllinoisJudgmentRecovery />} />
            <Route path="/wisconsin-judgment-recovery" element={<WisconsinJudgmentRecovery />} />
            <Route path="/minnesota-judgment-recovery" element={<MinnesotaJudgmentRecovery />} />

            {/* Client-Type Landing Pages */}
            <Route path="/landlord-judgment-recovery" element={<LandlordJudgmentRecovery />} />
            <Route path="/small-business-judgment-recovery" element={<SmallBusinessJudgmentRecovery />} />
            <Route path="/contractor-judgment-recovery" element={<ContractorJudgmentRecovery />} />

            {/* Creditor Routes */}
            <Route
              path="/creditor"
              element={
                <ProtectedRoute allowedRoles={["creditor", "admin", "staff"]}>
                  <CreditorDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/creditor/cases"
              element={
                <ProtectedRoute allowedRoles={["creditor", "admin", "staff"]}>
                  <MyCases />
                </ProtectedRoute>
              }
            />
            <Route
              path="/creditor/cases/:caseId"
              element={
                <ProtectedRoute allowedRoles={["creditor", "admin", "staff"]}>
                  <CaseDetail />
                </ProtectedRoute>
              }
            />
            <Route
              path="/creditor/cases/new"
              element={
                <ProtectedRoute allowedRoles={["creditor", "admin", "staff"]}>
                  <NewCase />
                </ProtectedRoute>
              }
            />
            <Route
              path="/creditor/batch-submit"
              element={
                <ProtectedRoute allowedRoles={["creditor", "admin", "staff"]}>
                  <BatchSubmission />
                </ProtectedRoute>
              }
            />
            <Route
              path="/creditor/batch-history"
              element={
                <ProtectedRoute allowedRoles={["creditor", "admin", "staff"]}>
                  <BatchHistory />
                </ProtectedRoute>
              }
            />
            <Route
              path="/creditor/bulk-contract-signing"
              element={
                <ProtectedRoute allowedRoles={["creditor", "admin", "staff"]}>
                  <BulkContractSigning />
                </ProtectedRoute>
              }
            />
            <Route
              path="/creditor/payouts"
              element={
                <ProtectedRoute allowedRoles={["creditor", "admin", "staff"]}>
                  <Payouts />
                </ProtectedRoute>
              }
            />

            {/* Debtor Routes */}
            <Route
              path="/debtor"
              element={
                <ProtectedRoute allowedRoles={["debtor", "admin", "staff"]}>
                  <DebtorDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/debtor/pay"
              element={
                <ProtectedRoute allowedRoles={["debtor", "admin", "staff"]}>
                  <MakePayment />
                </ProtectedRoute>
              }
            />
            <Route
              path="/debtor/verify"
              element={
                <ProtectedRoute allowedRoles={["debtor", "admin", "staff"]}>
                  <VerifyCase />
                </ProtectedRoute>
              }
            />
            <Route
              path="/debtor/payments"
              element={
                <ProtectedRoute allowedRoles={["debtor", "admin", "staff"]}>
                  <DebtorPaymentHistory />
                </ProtectedRoute>
              }
            />

            {/* Creditor Routes (additional) */}
            <Route
              path="/creditor/contracts"
              element={
                <ProtectedRoute allowedRoles={["creditor", "admin", "staff"]}>
                  <Contracts />
                </ProtectedRoute>
              }
            />
            <Route
              path="/creditor/settings"
              element={
                <ProtectedRoute allowedRoles={["creditor", "admin", "staff"]}>
                  <Settings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/creditor/organization-settings"
              element={
                <ProtectedRoute allowedRoles={["creditor", "admin", "staff"]}>
                  <OrganizationSettings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/creditor/invite-member"
              element={
                <ProtectedRoute allowedRoles={["creditor", "admin", "staff"]}>
                  <InviteTeamMember />
                </ProtectedRoute>
              }
            />
            <Route
              path="/creditor/referrals"
              element={
                <ProtectedRoute allowedRoles={["creditor", "admin", "staff"]}>
                  <ReferralDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/creditor/industry-tools"
              element={
                <ProtectedRoute allowedRoles={["creditor", "admin", "staff"]}>
                  <IndustryTools />
                </ProtectedRoute>
              }
            />

            {/* Admin Routes (core) */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <CommandCenter />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/operations"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <OperationsHub />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <MarketingDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/client-directory"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <ClientDirectory />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/client/:clientId/cases"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <ClientCases />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/cases/:caseId"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <AdminCaseDetail />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/case/:caseId"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <AdminCaseDetail />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/intake-hub"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <IntakeHub />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/partner-intake"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <PartnerIntakeHub />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/new-clients"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <NewClientsQueue />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/onboarding-pipeline"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <OnboardingPipeline />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/archived-clients"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <ArchivedClients />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/batch-queue"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <BatchQueue />
                </ProtectedRoute>
              }
            />

            {/* Operations & Enforcement */}
            <Route
              path="/admin/rolodex"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <RolodexManager />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/assets"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <AssetDiscovery />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/letter-campaigns"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <LetterCampaignManager />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/enforcement"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <EnforcementDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/enforcement-rules"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <EnforcementRulesManager />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/enforcement-forms"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <EnforcementFormsManager />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/enforcement-procedures"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <EnforcementProcedures />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/research-queue"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <ResearchQueuePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/sheriff-directory"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <SheriffDirectory />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/service-status"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <ServiceStatusDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/renewals"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <RenewalTracker />
                </ProtectedRoute>
              }
            />

            {/* Financials */}
            <Route
              path="/admin/cost-catalog"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <CostCatalog />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/costs-ledger"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <CostsLedger />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/interest-rules"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <InterestRules />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/manual-payment"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <ManualPayment />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/payment-center"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <PaymentCenter />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/payment-distribution"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <PaymentDistribution />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/payouts"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <PayoutsAdmin />
                </ProtectedRoute>
              }
            />

            {/* System */}
            <Route
              path="/admin/templates"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <TemplateManager />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/api-settings"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <APISettings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/security"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <SecurityCenter />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/audit-log"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <AuditLog />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/agents"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminAgentHub />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/agent-costs"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminAgentCosts />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/system-health"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminSystemHealth />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/agent-apis"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AgentAPIsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/cron-jobs"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <CronJobsPage />
                </ProtectedRoute>
              }
            />

            {/* Workflow tool - both route patterns for compatibility */}
            <Route
              path="/admin/enforcement-workflow/:caseId/:actionType"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <EnforcementWorkflow />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/enforcement/:caseId/:actionType"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <EnforcementWorkflow />
                </ProtectedRoute>
              }
            />

            {/* Additional Admin Routes */}
            <Route
              path="/admin/intake/:organizationId"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <IntakeOrganizationReview />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/intake/:organizationId/case/:caseId"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <IntakeCaseReview />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/intake"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <IntakeQueue />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/pricing-management"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <PricingManagement />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/business-settings"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <BusinessSettings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/notarization-settings"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <NotarizationSettings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/notarization-queue"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <NotarizationQueue />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/contract-review"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <ContractReview />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/acknowledgment-review"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <AcknowledgmentReview />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/partner-management"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <PartnerManagement />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/partner-analytics"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <PartnerAnalytics />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/partner-contracts"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <PartnerContractReview />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/new-partners"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <NewPartnersQueue />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/partner-case-review"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <PartnerCaseReview />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/partner-onboarding"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <PartnerOnboardingPipeline />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/marketing"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <MarketingDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/leads-analytics"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <LeadsAnalytics />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/leads-inbox"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <LeadsInbox />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/bulk-submissions"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <BulkSubmissionsInbox />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/reports/costs"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <CostAnalysis />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/reports/enforcement"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <EnforcementAnalytics />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/reports/profitability"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <ClientProfitability />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/seo-metrics"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <SEOMetrics />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/blog"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <BlogManager />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/blog/new"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <BlogEditor />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/blog/edit/:postId"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <BlogEditor />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/email-templates"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <EmailTemplates />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/debtor-users"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <DebtorUserManagement />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/bankruptcy-cases"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <BankruptcyCases />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/debtor-conflicts"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <DebtorConflicts />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/discovery/:caseId"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <DiscoveryDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/debtor-intelligence/:caseId"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <DebtorIntelligence />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/rolodex/organization/:orgId"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <RolodexOrganizationProfile />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/templates/upload"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <TemplateUploader />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/templates/fixer"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <TemplateBackslashFixer />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/templates/verifier"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <TemplateVerifier />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/templates/field-checker"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <TemplateFieldChecker />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/templates/edit/:templateId"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <TemplateEditor />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/rejected-cases"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <RejectedCases />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/case-activation"
              element={
                <ProtectedRoute allowedRoles={["admin", "staff"]}>
                  <CaseActivation />
                </ProtectedRoute>
              }
            />

            {/* Creditor (additional) */}
            <Route
              path="/creditor/sign-contract/:caseId"
              element={
                <ProtectedRoute allowedRoles={["creditor", "admin", "staff"]}>
                  <SignContract />
                </ProtectedRoute>
              }
            />
            <Route
              path="/creditor/sign-single/:caseId"
              element={
                <ProtectedRoute allowedRoles={["creditor", "admin", "staff"]}>
                  <SignSingleContract />
                </ProtectedRoute>
              }
            />
            <Route
              path="/creditor/contract-signing/:batchId"
              element={
                <ProtectedRoute allowedRoles={["creditor", "admin", "staff"]}>
                  <ContractSigning />
                </ProtectedRoute>
              }
            />
            <Route
              path="/creditor/contract-amendment/:caseId"
              element={
                <ProtectedRoute allowedRoles={["creditor", "admin", "staff"]}>
                  <ContractAmendment />
                </ProtectedRoute>
              }
            />
            <Route
              path="/creditor/organization-contract-type"
              element={
                <ProtectedRoute allowedRoles={["creditor", "admin", "staff"]}>
                  <OrganizationContractType />
                </ProtectedRoute>
              }
            />
            <Route
              path="/creditor/acknowledgments"
              element={
                <ProtectedRoute allowedRoles={["creditor", "admin", "staff"]}>
                  <AcknowledgmentSigning />
                </ProtectedRoute>
              }
            />
            <Route
              path="/creditor/acknowledgment-notarization/:caseId"
              element={
                <ProtectedRoute allowedRoles={["creditor", "admin", "staff"]}>
                  <AcknowledgmentNotarization />
                </ProtectedRoute>
              }
            />
            <Route
              path="/creditor/accept-invitation"
              element={<AcceptInvitation />}
            />

            {/* Legal Pages */}
            <Route path="/legal/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/legal/terms-of-service" element={<TermsOfService />} />
            <Route path="/legal/cookie-policy" element={<CookiePolicy />} />
            <Route path="/legal/compliance" element={<RegulatoryCompliance />} />
            <Route path="/legal/disclaimers" element={<Disclaimers />} />
            <Route path="/legal/dpa" element={<DataProcessingAddendum />} />

            {/* Admin-only Internal SOPs */}
            <Route
              path="/admin/internal-sops"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <InternalSOPs />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<NotFound />} />

          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </AppErrorBoundary>
);

export default App;

