import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { 
  CheckCircle, 
  FileText, 
  Search, 
  Gavel, 
  AlertTriangle,
  ArrowRight,
  Clock,
  Target,
  Info
} from "lucide-react";

interface NextActionPanelProps {
  caseId: string;
  caseStatus: string;
  hasBankruptcy?: boolean;
  onActionClick?: (action: string) => void;
  onTabChange?: (tab: string) => void;
}

interface ActionConfig {
  icon: React.ElementType;
  title: string;
  description: string;
  why: string;
  howTo: string[];
  estimatedTime: string;
  buttonText: string;
  action: string;
  targetTab?: string;
  variant: "default" | "destructive" | "outline" | "secondary";
  bgColor: string;
}

export function NextActionPanel({ 
  caseId, 
  caseStatus, 
  hasBankruptcy,
  onActionClick,
  onTabChange
}: NextActionPanelProps) {
  const [hasDebtorProfile, setHasDebtorProfile] = useState<boolean | null>(null);
  const [hasVerifiedAssets, setHasVerifiedAssets] = useState<boolean | null>(null);
  const [hasEnforcementAction, setHasEnforcementAction] = useState<boolean | null>(null);
  const [contractStatus, setContractStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [contractDialogOpen, setContractDialogOpen] = useState(false);

  useEffect(() => {
    const fetchCaseState = async () => {
      try {
        const [profileRes, assetRes, enforcementRes, contractRes] = await Promise.all([
          supabase.from("debtor_profiles").select("id", { count: "exact", head: true }).eq("case_id", caseId),
          supabase.from("debtor_assets").select("id", { count: "exact", head: true }).eq("case_id", caseId).eq("verified", true),
          supabase.from("enforcement_actions").select("id", { count: "exact", head: true }).eq("case_id", caseId),
          supabase.from("documents").select("signed_at, signature_data").eq("case_id", caseId).eq("document_type", "assignment_of_judgment").maybeSingle(),
        ]);

        setHasDebtorProfile((profileRes.count || 0) > 0);
        setHasVerifiedAssets((assetRes.count || 0) > 0);
        setHasEnforcementAction((enforcementRes.count || 0) > 0);
        
        if (contractRes.data?.signed_at) {
          setContractStatus("signed");
        } else if (contractRes.data) {
          setContractStatus("pending");
        } else {
          setContractStatus("not_generated");
        }
      } catch (error) {
        console.error("Error fetching case state:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchCaseState();
  }, [caseId]);

  const getNextAction = (): ActionConfig | null => {
    if (hasBankruptcy) {
      return {
        icon: AlertTriangle,
        title: "⚠️ STOP: Bankruptcy Detected",
        description: "All enforcement activities must cease immediately.",
        why: "Federal law (11 U.S.C. § 362) imposes an automatic stay that prohibits collection actions. Violating this can result in sanctions and damages.",
        howTo: [
          "Review the bankruptcy case details in the alert above",
          "Check PACER for the official filing documents",
          "Determine if the debt is dischargeable",
          "File a proof of claim if applicable",
          "Do NOT initiate any new collection actions"
        ],
        estimatedTime: "Varies - consult bankruptcy status",
        buttonText: "Review Bankruptcy Details",
        action: "review_bankruptcy",
        variant: "destructive",
        bgColor: "bg-red-50 border-red-300"
      };
    }

    switch (caseStatus) {
      case "pending_review":
        return {
          icon: FileText,
          title: "Step 1: Review & Approve This Case",
          description: "This case needs your review before proceeding.",
          why: "We need to verify the judgment is valid, enforceable, and meets our acceptance criteria before investing resources.",
          howTo: [
            "Review the judgment documents uploaded by the client",
            "Verify the judgment date hasn't expired (check statute of limitations)",
            "Confirm the judgment amount and debtor information",
            "Check for any red flags (prior bankruptcies, small amounts)",
            "Click 'Approve' to send the contract, or 'Reject' with reason"
          ],
          estimatedTime: "5-10 minutes",
          buttonText: "Go to Intake Review",
          action: "intake_review",
          variant: "default",
          bgColor: "bg-yellow-50 border-yellow-300"
        };

      case "contract_pending":
        return {
          icon: Clock,
          title: "Step 2: Waiting for Client Signature",
          description: "The assignment contract has been sent to the client.",
          why: "We cannot proceed without a signed assignment contract transferring collection rights to us.",
          howTo: [
            "Contract was sent to the client's email",
            "Client must open the contract and provide their signature",
            "Once signed, the case will automatically move to 'Contract Signed' status",
            "If no response after 3 days, follow up with the client"
          ],
          estimatedTime: "Waiting on client (typically 1-3 days)",
          buttonText: "View Contract Status",
          action: "view_contract",
          variant: "secondary",
          bgColor: "bg-blue-50 border-blue-300"
        };

      case "contract_signed":
        return {
          icon: CheckCircle,
          title: "Step 3: Activate This Case",
          description: "Contract signed! Ready to begin enforcement.",
          why: "Activating the case officially starts our work and begins tracking time and costs.",
          howTo: [
            "Verify the contract signature is valid",
            "Confirm client payment information is on file",
            "Click 'Activate Case' to change status to Active",
            "This will enable all enforcement tools and research features"
          ],
          estimatedTime: "2 minutes",
          buttonText: "Activate Case",
          action: "activate_case",
          variant: "default",
          bgColor: "bg-green-50 border-green-300"
        };

      case "active":
        if (!hasDebtorProfile) {
          return {
            icon: Search,
            title: "Step 4: Run Debtor Research",
            description: "Find assets and employment before enforcement.",
            why: "We can't garnish wages or levy bank accounts without knowing where the debtor works and banks. This step is critical.",
            howTo: [
              "Go to the 'Intelligence' tab below",
              "Click 'Employment' to search for employers",
              "Click 'Address' to find current addresses",
              "Click 'Social' to find social media profiles with clues",
              "For better results, use TLO or Work Number (paid services)",
              "Enter any findings manually if you have external data"
            ],
            estimatedTime: "15-30 minutes",
            buttonText: "Go to Intelligence Tab",
            action: "start_research",
            targetTab: "intelligence",
            variant: "default",
            bgColor: "bg-purple-50 border-purple-300"
          };
        }

        if (!hasVerifiedAssets) {
          return {
            icon: Target,
            title: "Step 5: Verify Discovered Assets",
            description: "Confirm assets are real and attachable.",
            why: "Enforcement actions cost money to file. We need to verify assets exist before spending those costs.",
            howTo: [
              "Go to the 'Assets' tab below",
              "Review each discovered asset",
              "For employment: Call the employer to confirm employment",
              "For bank accounts: Verify account is active",
              "Toggle 'Verified' for confirmed assets",
              "Mark assets as 'Exempt' if they're protected (wages below threshold, etc.)"
            ],
            estimatedTime: "10-20 minutes per asset",
            buttonText: "Go to Assets Tab",
            action: "verify_assets",
            targetTab: "assets",
            variant: "default",
            bgColor: "bg-indigo-50 border-indigo-300"
          };
        }

        if (!hasEnforcementAction) {
          return {
            icon: Gavel,
            title: "Step 6: Select Enforcement Method",
            description: "Choose how to collect: garnishment, levy, or lien.",
            why: "With verified assets, we can now file the appropriate enforcement action to collect the judgment.",
            howTo: [
              "Go to the 'Enforcement' tab below",
              "Review the Enforcement Path Selector",
              "For wages: Select 'Wage Garnishment' (best for employed debtors)",
              "For bank accounts: Select 'Bank Levy' (one-time seizure)",
              "For property: Select 'Property Lien' (long-term security)",
              "Complete the required forms and file with the court"
            ],
            estimatedTime: "30-60 minutes to prepare documents",
            buttonText: "Go to Enforcement Tab",
            action: "select_enforcement",
            targetTab: "enforcement",
            variant: "default",
            bgColor: "bg-orange-50 border-orange-300"
          };
        }

        return {
          icon: CheckCircle,
          title: "Enforcement In Progress",
          description: "Monitor your filed actions and track payments.",
          why: "Active enforcement actions need monitoring for service confirmation, employer responses, and payments.",
          howTo: [
            "Check the 'Enforcement' tab for action status",
            "Watch for garnishment renewals (Michigan: 182 days)",
            "Monitor payments in the 'Financials' tab",
            "Follow up on any failed service attempts"
          ],
          estimatedTime: "Ongoing monitoring",
          buttonText: "View Enforcement Status",
          action: "view_enforcement",
          targetTab: "enforcement",
          variant: "secondary",
          bgColor: "bg-emerald-50 border-emerald-300"
        };

      case "settled":
      case "closed":
        return null;

      default:
        return null;
    }
  };

  const handleAction = (action: string, targetTab?: string) => {
    onActionClick?.(action);
    
    if (targetTab && onTabChange) {
      onTabChange(targetTab);
      return;
    }
    
    if (action === "view_contract") {
      setContractDialogOpen(true);
      return;
    }

    // For actions that navigate to other pages
    const navigationMap: Record<string, string> = {
      intake_review: `/admin/intake/case/${caseId}`,
      activate_case: `/admin/case-activation`,
      review_bankruptcy: `/admin/bankruptcy-cases`,
    };

    if (navigationMap[action]) {
      window.location.href = navigationMap[action];
    }
  };

  if (loading) {
    return (
      <Card className="border-2 border-dashed animate-pulse">
        <CardContent className="p-6">
          <div className="h-24 bg-muted rounded" />
        </CardContent>
      </Card>
    );
  }

  const nextAction = getNextAction();

  if (!nextAction) {
    return null;
  }

  const Icon = nextAction.icon;

  return (
    <>
      <Card className={`border-2 ${nextAction.bgColor}`}>
        <CardContent className="p-6">
          <div className="flex items-start gap-4">
            <div className={`p-3 rounded-full ${nextAction.variant === 'destructive' ? 'bg-red-100' : 'bg-primary/10'}`}>
              <Icon className={`h-6 w-6 ${nextAction.variant === 'destructive' ? 'text-red-600' : 'text-primary'}`} />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-semibold text-lg">{nextAction.title}</h3>
                <Badge variant={nextAction.variant === 'destructive' ? 'destructive' : 'secondary'}>
                  Next Action
                </Badge>
              </div>
              <p className="text-muted-foreground mb-3">{nextAction.description}</p>
              
              {/* WHY Section */}
              <div className="bg-background/50 rounded-lg p-3 mb-3 border">
                <div className="flex items-start gap-2">
                  <Info className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-blue-800">Why this step?</p>
                    <p className="text-sm text-muted-foreground">{nextAction.why}</p>
                  </div>
                </div>
              </div>

              {/* HOW TO Section */}
              <div className="bg-background/50 rounded-lg p-3 mb-3 border">
                <p className="text-sm font-medium mb-2">How to complete:</p>
                <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
                  {nextAction.howTo.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
                <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  Estimated time: {nextAction.estimatedTime}
                </p>
              </div>

              <Button 
                variant={nextAction.variant}
                onClick={() => handleAction(nextAction.action, nextAction.targetTab)}
              >
                {nextAction.buttonText}
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Contract Status Dialog */}
      <Dialog open={contractDialogOpen} onOpenChange={setContractDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Contract Status</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-4 bg-muted rounded-lg">
              {contractStatus === "signed" ? (
                <>
                  <CheckCircle className="h-8 w-8 text-green-600" />
                  <div>
                    <p className="font-medium">Contract Signed</p>
                    <p className="text-sm text-muted-foreground">The client has signed the assignment contract.</p>
                  </div>
                </>
              ) : contractStatus === "pending" ? (
                <>
                  <Clock className="h-8 w-8 text-yellow-600" />
                  <div>
                    <p className="font-medium">Awaiting Signature</p>
                    <p className="text-sm text-muted-foreground">Contract sent to client, waiting for their signature.</p>
                  </div>
                </>
              ) : (
                <>
                  <FileText className="h-8 w-8 text-muted-foreground" />
                  <div>
                    <p className="font-medium">Contract Not Generated</p>
                    <p className="text-sm text-muted-foreground">The contract hasn't been generated yet.</p>
                  </div>
                </>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              Once the contract is signed, you can activate the case to begin enforcement.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
