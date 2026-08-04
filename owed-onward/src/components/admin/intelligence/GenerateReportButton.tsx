import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FileDown, Loader2 } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "sonner";
import jsPDF from "jspdf";

interface GenerateReportButtonProps {
  caseData: any;
  leads: any[];
  assets: any[];
  verificationScore: any;
}

export function GenerateReportButton({ 
  caseData, 
  leads, 
  assets,
  verificationScore 
}: GenerateReportButtonProps) {
  const [generating, setGenerating] = useState(false);

  const generatePDF = async () => {
    setGenerating(true);
    try {
      const pdf = new jsPDF();
      let yPos = 20;

      // Title
      pdf.setFontSize(18);
      pdf.text("Debtor Intelligence Report", 105, yPos, { align: "center" });
      yPos += 15;

      // Case Information
      pdf.setFontSize(12);
      pdf.setFont(undefined, "bold");
      pdf.text("Case Information", 20, yPos);
      yPos += 8;
      
      pdf.setFont(undefined, "normal");
      pdf.setFontSize(10);
      pdf.text(`Case #: ${caseData?.case_number}`, 20, yPos);
      yPos += 6;
      pdf.text(`Debtor: ${caseData?.debtor_name}`, 20, yPos);
      yPos += 6;
      pdf.text(`Judgment Amount: $${caseData?.original_judgment_amount?.toLocaleString() || "0"}`, 20, yPos);
      yPos += 6;
      pdf.text(`Judgment Date: ${caseData?.judgment_date ? new Date(caseData.judgment_date).toLocaleDateString() : "N/A"}`, 20, yPos);
      yPos += 12;

      // Verification Score
      if (verificationScore) {
        pdf.setFont(undefined, "bold");
        pdf.setFontSize(12);
        pdf.text("Verification Status", 20, yPos);
        yPos += 8;
        
        pdf.setFont(undefined, "normal");
        pdf.setFontSize(10);
        pdf.text(`Composite Score: ${verificationScore.composite_score}/100`, 20, yPos);
        yPos += 6;
        pdf.text(`Confidence Level: ${verificationScore.confidence_level?.toUpperCase()}`, 20, yPos);
        yPos += 6;
        pdf.text(`Tier Recommendation: ${verificationScore.tier_recommendation?.replace('_', ' ').toUpperCase()}`, 20, yPos);
        yPos += 12;
      }

      // Employment
      const employmentLeads = leads?.filter(l => l.lead_type === "employment" && l.status === "verified") || [];
      if (employmentLeads.length > 0) {
        pdf.setFont(undefined, "bold");
        pdf.setFontSize(12);
        pdf.text("Verified Employment", 20, yPos);
        yPos += 8;
        
        pdf.setFont(undefined, "normal");
        pdf.setFontSize(10);
        employmentLeads.slice(0, 3).forEach(lead => {
          pdf.text(`• ${lead.data?.employer || lead.data?.company_name}`, 25, yPos);
          yPos += 6;
          if (lead.data?.employer_address) {
            pdf.text(`  ${lead.data.employer_address}`, 28, yPos);
            yPos += 6;
          }
        });
        yPos += 6;
      }

      // Addresses
      const addressLeads = leads?.filter(l => l.lead_type === "address" && l.status === "verified") || [];
      if (addressLeads.length > 0) {
        pdf.setFont(undefined, "bold");
        pdf.setFontSize(12);
        pdf.text("Verified Addresses", 20, yPos);
        yPos += 8;
        
        pdf.setFont(undefined, "normal");
        pdf.setFontSize(10);
        addressLeads.slice(0, 3).forEach(lead => {
          const addr = lead.data?.address || lead.data?.validated_address;
          const addrStr = typeof addr === 'string' ? addr : `${addr?.address}, ${addr?.city}, ${addr?.state} ${addr?.zip}`;
          pdf.text(`• ${addrStr}`, 25, yPos);
          yPos += 6;
        });
        yPos += 6;
      }

      // Assets
      if (assets && assets.length > 0) {
        pdf.setFont(undefined, "bold");
        pdf.setFontSize(12);
        pdf.text("Known Assets", 20, yPos);
        yPos += 8;
        
        pdf.setFont(undefined, "normal");
        pdf.setFontSize(10);
        assets.slice(0, 5).forEach(asset => {
          pdf.text(`• ${asset.description}`, 25, yPos);
          yPos += 6;
          if (asset.estimated_value) {
            pdf.text(`  Est. Value: $${asset.estimated_value.toLocaleString()}`, 28, yPos);
            yPos += 6;
          }
        });
      }

      // Footer
      pdf.setFontSize(8);
      pdf.setTextColor(128, 128, 128);
      pdf.text(
        `Generated: ${new Date().toLocaleString()} • Confidential Intelligence Report`,
        105,
        280,
        { align: "center" }
      );

      // Save PDF
      pdf.save(`Intelligence_Report_${caseData?.case_number}_${Date.now()}.pdf`);
      toast.success("Intelligence report generated successfully");
    } catch (error) {
      console.error("PDF generation error:", error);
      toast.error("Failed to generate report");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button 
            onClick={generatePDF} 
            disabled={generating}
            variant="outline"
            size="sm"
          >
            {generating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileDown className="h-4 w-4" />
            )}
            <span className="ml-1.5 hidden sm:inline">Report</span>
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="max-w-xs">
          <p className="font-medium">Generate PDF Report</p>
          <p className="text-xs text-muted-foreground">
            Case summary, verification score, verified employment, addresses, and known assets
          </p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
