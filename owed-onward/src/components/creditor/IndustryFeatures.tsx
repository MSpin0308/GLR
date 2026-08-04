import { usePartnerStatus } from "@/hooks/usePartnerStatus";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Upload, Link as LinkIcon, Shield } from "lucide-react";

export function IndustryFeatures() {
  const { industryType } = usePartnerStatus();

  if (!industryType) return null;

  const industryConfig: Record<string, {
    title: string;
    features: Array<{
      icon: typeof FileText;
      title: string;
      description: string;
      action: string;
      link: string;
    }>;
  }> = {
    law_firm: {
      title: "Law Firm Tools",
      features: [
        {
          icon: FileText,
          title: "Bar-Compliant Contracts",
          description: "Pre-approved referral fee agreements for your jurisdiction",
          action: "View Templates",
          link: "/creditor/contracts"
        },
        {
          icon: Shield,
          title: "Ethics Compliance",
          description: "Automated compliance checks for fee-sharing rules",
          action: "View Report",
          link: "/creditor/settings"
        },
        {
          icon: LinkIcon,
          title: "Client Referral Portal",
          description: "White-labeled portal for your clients to submit cases",
          action: "Configure Portal",
          link: "/creditor/referrals"
        },
      ]
    },
    landlord: {
      title: "Landlord & Property Management Tools",
      features: [
        {
          icon: Upload,
          title: "Bulk Tenant Upload",
          description: "Import tenant judgments from property management software",
          action: "Upload Now",
          link: "/creditor/batch-submission"
        },
        {
          icon: FileText,
          title: "Lease Integration",
          description: "Auto-generate collection cases from expired leases",
          action: "Connect System",
          link: "/creditor/settings"
        },
        {
          icon: Shield,
          title: "Rent Recovery Automation",
          description: "Automatic filing when rent is X days past due",
          action: "Set Rules",
          link: "/creditor/settings"
        },
      ]
    },
    property_management: {
      title: "Property Management Tools",
      features: [
        {
          icon: Upload,
          title: "Bulk Property Upload",
          description: "Import multiple properties and tenants at once",
          action: "Upload Now",
          link: "/creditor/batch-submission"
        },
        {
          icon: FileText,
          title: "Multi-Property Dashboard",
          description: "Track collections across all your properties",
          action: "View Dashboard",
          link: "/creditor/dashboard"
        },
        {
          icon: Shield,
          title: "Tenant Screening Integration",
          description: "Connect with tenant screening services",
          action: "Configure",
          link: "/creditor/settings"
        },
      ]
    },
    medical: {
      title: "Medical Practice Tools",
      features: [
        {
          icon: Shield,
          title: "HIPAA Compliance",
          description: "Secure, encrypted case submissions and communications",
          action: "View Compliance",
          link: "/creditor/settings"
        },
        {
          icon: LinkIcon,
          title: "EHR Integration",
          description: "Connect your EHR system for automatic balance exports",
          action: "Configure",
          link: "/creditor/settings"
        },
        {
          icon: FileText,
          title: "Insurance Coordination",
          description: "Track insurance payments and patient responsibility",
          action: "View Tools",
          link: "/creditor/my-cases"
        },
      ]
    },
    contractor: {
      title: "Contractor & Tradesperson Tools",
      features: [
        {
          icon: Shield,
          title: "Mechanic's Lien Filing",
          description: "Automatic lien filing on unpaid projects",
          action: "File Lien",
          link: "/creditor/new-case"
        },
        {
          icon: FileText,
          title: "Progress Payment Tracking",
          description: "Track draws and retainage across multiple projects",
          action: "View Projects",
          link: "/creditor/my-cases"
        },
        {
          icon: Upload,
          title: "Contract Upload",
          description: "Upload construction contracts for automatic claim tracking",
          action: "Upload Contracts",
          link: "/creditor/contracts"
        },
      ]
    },
    lender: {
      title: "Lender Tools",
      features: [
        {
          icon: FileText,
          title: "Loan Portfolio Management",
          description: "Track and manage multiple loan judgments",
          action: "View Portfolio",
          link: "/creditor/my-cases"
        },
        {
          icon: Upload,
          title: "Bulk Loan Upload",
          description: "Import loan data from your loan management system",
          action: "Upload Now",
          link: "/creditor/batch-submission"
        },
        {
          icon: Shield,
          title: "Collateral Tracking",
          description: "Monitor collateral and recovery options",
          action: "View Tools",
          link: "/creditor/my-cases"
        },
      ]
    },
  };

  const config = industryConfig[industryType];
  if (!config) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{config.title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 md:grid-cols-3">
          {config.features.map((feature, idx) => (
            <Card key={idx} className="border-muted">
              <CardContent className="pt-6">
                <feature.icon className="h-8 w-8 text-primary mb-4" />
                <h3 className="font-semibold mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground mb-4">{feature.description}</p>
                <Button variant="outline" size="sm" onClick={() => window.location.href = feature.link}>
                  {feature.action}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
