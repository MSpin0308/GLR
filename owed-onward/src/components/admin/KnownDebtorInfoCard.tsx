import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { User, MapPin, Phone, Mail, Hash, Loader2, CheckCircle2, Plus } from "lucide-react";

interface KnownDebtorInfoCardProps {
  caseData: any;
  caseId: string;
  onLeadsCreated: () => void;
}

export function KnownDebtorInfoCard({ caseData, caseId, onLeadsCreated }: KnownDebtorInfoCardProps) {
  const [creating, setCreating] = useState(false);

  const hasAddress = caseData?.debtor_address_line1 || caseData?.debtor_city;
  const hasPhone = caseData?.debtor_phone;
  const hasEmail = caseData?.debtor_email;
  const hasSSN = caseData?.debtor_ssn_last4;

  const formatAddress = () => {
    const parts = [
      caseData?.debtor_address_line1,
      caseData?.debtor_address_line2,
      caseData?.debtor_city,
      caseData?.debtor_state,
      caseData?.debtor_zip_code
    ].filter(Boolean);
    return parts.join(", ");
  };

  const createLeadsFromKnownData = async () => {
    setCreating(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const leadsToCreate = [];

      // Create address lead if we have address info
      if (hasAddress) {
        leadsToCreate.push({
          case_id: caseId,
          lead_type: "address",
          source: "client_submitted",
          confidence_score: 0.90,
          status: "verified",
          data: {
            address: formatAddress(),
            address_type: "current",
            reasoning: "Address provided by creditor during case submission",
            address_line1: caseData?.debtor_address_line1,
            address_line2: caseData?.debtor_address_line2,
            city: caseData?.debtor_city,
            state: caseData?.debtor_state,
            zip_code: caseData?.debtor_zip_code,
          }
        });
      }

      // Create phone lead if we have phone
      if (hasPhone) {
        leadsToCreate.push({
          case_id: caseId,
          lead_type: "phone",
          source: "client_submitted",
          confidence_score: 0.85,
          status: "verified",
          data: {
            phone: caseData?.debtor_phone,
            reasoning: "Phone provided by creditor during case submission",
          }
        });
      }

      // Create email lead if we have email
      if (hasEmail) {
        leadsToCreate.push({
          case_id: caseId,
          lead_type: "email",
          source: "client_submitted",
          confidence_score: 0.85,
          status: "verified",
          data: {
            email: caseData?.debtor_email,
            reasoning: "Email provided by creditor during case submission",
          }
        });
      }

      if (leadsToCreate.length === 0) {
        toast.info("No known debtor data available to create leads from");
        return;
      }

      const { error } = await supabase
        .from("debtor_intelligence_leads")
        .insert(leadsToCreate);

      if (error) throw error;

      // Log activity
      await supabase.from("case_activities").insert({
        case_id: caseId,
        activity_type: "research",
        description: `Created ${leadsToCreate.length} verified lead(s) from known case data`,
        performed_by: user?.id || null,
        internal_only: false,
      });

      toast.success(`Created ${leadsToCreate.length} verified lead(s) from known data`);
      onLeadsCreated();
    } catch (error: any) {
      console.error("Error creating leads:", error);
      toast.error(error.message || "Failed to create leads");
    } finally {
      setCreating(false);
    }
  };

  return (
    <Card className="border-primary/20 bg-primary/5">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <User className="h-5 w-5" />
          Known Debtor Information
        </CardTitle>
        <CardDescription>
          Data provided during case submission - click to create verified leads
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Debtor Name */}
        <div className="flex items-start gap-3">
          <User className="h-4 w-4 mt-1 text-muted-foreground" />
          <div className="flex-1">
            <p className="font-medium">{caseData?.debtor_name || "Unknown"}</p>
            {hasSSN && (
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Hash className="h-3 w-3" />
                SSN: ***-**-{caseData.debtor_ssn_last4}
              </p>
            )}
          </div>
          <Badge variant="outline">From Case</Badge>
        </div>

        {/* Address */}
        {hasAddress && (
          <div className="flex items-start gap-3">
            <MapPin className="h-4 w-4 mt-1 text-muted-foreground" />
            <div className="flex-1">
              <p className="text-sm">{formatAddress()}</p>
              {caseData?.debtor_county && (
                <p className="text-xs text-muted-foreground">{caseData.debtor_county} County</p>
              )}
            </div>
            <Badge variant="secondary" className="text-xs">Address</Badge>
          </div>
        )}

        {/* Phone */}
        {hasPhone && (
          <div className="flex items-center gap-3">
            <Phone className="h-4 w-4 text-muted-foreground" />
            <p className="text-sm flex-1">{caseData.debtor_phone}</p>
            <Badge variant="secondary" className="text-xs">Phone</Badge>
          </div>
        )}

        {/* Email */}
        {hasEmail && (
          <div className="flex items-center gap-3">
            <Mail className="h-4 w-4 text-muted-foreground" />
            <p className="text-sm flex-1">{caseData.debtor_email}</p>
            <Badge variant="secondary" className="text-xs">Email</Badge>
          </div>
        )}

        {/* Create Leads Button */}
        {(hasAddress || hasPhone || hasEmail) && (
          <Button 
            onClick={createLeadsFromKnownData} 
            disabled={creating}
            className="w-full mt-2"
            variant="default"
          >
            {creating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creating Leads...
              </>
            ) : (
              <>
                <Plus className="mr-2 h-4 w-4" />
                Create Verified Leads from Known Data
              </>
            )}
          </Button>
        )}

        {!hasAddress && !hasPhone && !hasEmail && (
          <p className="text-sm text-muted-foreground text-center py-2">
            No contact or address information available. Use AI searches or add leads manually.
          </p>
        )}
      </CardContent>
    </Card>
  );
}