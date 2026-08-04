import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { FileEdit, ChevronDown, Clock, User } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { format } from "date-fns";

interface EnrichmentEntry {
  id: string;
  created_at: string;
  user_id: string | null;
  new_values: Record<string, any>;
  action: string;
}

interface RecentEnrichmentsCardProps {
  caseId: string;
}

const FIELD_LABELS: Record<string, string> = {
  debtor_first_name: "First Name",
  debtor_middle_name: "Middle Name",
  debtor_last_name: "Last Name",
  debtor_dob: "Date of Birth",
  debtor_ssn_full: "SSN",
  debtor_dl_number: "Driver's License",
  debtor_email: "Email",
  debtor_phone: "Phone",
  debtor_address_line1: "Address",
  debtor_city: "City",
  debtor_state: "State",
  debtor_zip_code: "ZIP Code",
  employer_name: "Employer Name",
  employer_address: "Employer Address",
  employer_phone: "Employer Phone",
  known_bank_name: "Known Bank",
  vehicle_description: "Vehicle Description",
  debtor_facebook_url: "Facebook",
  debtor_linkedin_url: "LinkedIn",
  debtor_spouse_name: "Spouse Name",
  address_last_verified_date: "Address Last Verified",
  employment_last_verified_date: "Employment Last Verified",
  info_source: "Information Source",
};

export function RecentEnrichmentsCard({ caseId }: RecentEnrichmentsCardProps) {
  const [enrichments, setEnrichments] = useState<EnrichmentEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(true);
  const [profiles, setProfiles] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchEnrichments();
  }, [caseId]);

  const fetchEnrichments = async () => {
    try {
      // Fetch audit log entries for case enrichment actions
      const { data, error } = await supabase
        .from("audit_log")
        .select("id, created_at, user_id, new_values, action")
        .eq("entity_id", caseId)
        .eq("entity_type", "cases")
        .in("action", ["case_enriched", "UPDATE"])
        .order("created_at", { ascending: false })
        .limit(20);

      if (error) throw error;

      // Filter to only show entries with actual field changes
      const filtered = (data || []).filter(entry => {
        const values = entry.new_values as Record<string, any>;
        return values && Object.keys(values).length > 0;
      });

      setEnrichments(filtered as EnrichmentEntry[]);

      // Fetch profile names for user IDs
      const userIds = [...new Set(filtered.map(e => e.user_id).filter(Boolean))];
      if (userIds.length > 0) {
        const { data: profileData } = await supabase
          .from("profiles")
          .select("id, full_name, email")
          .in("id", userIds);

        if (profileData) {
          const profileMap: Record<string, string> = {};
          profileData.forEach(p => {
            profileMap[p.id] = p.full_name || p.email || "Unknown";
          });
          setProfiles(profileMap);
        }
      }
    } catch (error) {
      console.error("Error fetching enrichments:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading || enrichments.length === 0) {
    return null;
  }

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <Card className="border-green-500/50 bg-green-50/30">
        <CardHeader className="py-3">
          <CollapsibleTrigger asChild>
            <div className="flex items-center justify-between cursor-pointer">
              <div className="flex items-center gap-2">
                <FileEdit className="h-5 w-5 text-green-600" />
                <CardTitle className="text-base text-green-800">
                  Recent Updates ({enrichments.length})
                </CardTitle>
              </div>
              <ChevronDown
                className={`h-5 w-5 text-green-600 transition-transform ${isOpen ? "rotate-180" : ""}`}
              />
            </div>
          </CollapsibleTrigger>
          <p className="text-xs text-muted-foreground mt-1">
            Recent changes made by creditors or admin
          </p>
        </CardHeader>
        <CollapsibleContent>
          <CardContent className="pt-0 space-y-3">
            {enrichments.map((entry) => {
              const values = entry.new_values || {};
              const fieldCount = Object.keys(values).length;

              return (
                <div key={entry.id} className="p-3 bg-white rounded-lg border">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2 text-sm">
                      <Clock className="h-3 w-3 text-muted-foreground" />
                      <span className="text-muted-foreground">
                        {format(new Date(entry.created_at), "MMM d, yyyy h:mm a")}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <User className="h-3 w-3 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">
                        {entry.user_id ? profiles[entry.user_id] || "User" : "System"}
                      </span>
                    </div>
                  </div>
                  <Badge variant="outline" className="mb-2">
                    {fieldCount} field{fieldCount > 1 ? "s" : ""} updated
                  </Badge>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    {Object.entries(values).slice(0, 6).map(([key, value]) => {
                      // Skip internal fields
                      if (key === "updated_at" || key === "id") return null;
                      
                      return (
                        <div key={key} className="flex flex-col">
                          <span className="text-xs text-muted-foreground capitalize">
                            {FIELD_LABELS[key] || key.replace(/_/g, " ")}
                          </span>
                          <span className="font-medium truncate">
                            {value === true ? "Yes" : value === false ? "No" : String(value || "-")}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  {Object.keys(values).length > 6 && (
                    <p className="text-xs text-muted-foreground mt-2">
                      +{Object.keys(values).length - 6} more fields
                    </p>
                  )}
                </div>
              );
            })}
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}
