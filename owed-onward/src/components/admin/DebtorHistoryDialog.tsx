import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  Copy,
  User,
  MapPin,
  Briefcase,
  Building,
  Phone,
  Mail,
  Calendar,
  DollarSign,
  FileText,
  History,
} from "lucide-react";

interface DebtorCase {
  id: string;
  case_number: string;
  debtor_name: string;
  debtor_ssn_last4: string | null;
  debtor_address_line1: string | null;
  debtor_city: string | null;
  debtor_state: string | null;
  debtor_zip_code: string | null;
  debtor_phone: string | null;
  debtor_email: string | null;
  employer_name: string | null;
  employer_address: string | null;
  employer_phone: string | null;
  original_judgment_amount: number;
  judgment_date: string;
  status: string;
  archived_at: string | null;
  organization_id: string;
  organizations?: { name: string } | null;
}

interface DebtorHistoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  debtorName: string;
  ssnLast4?: string | null;
}

export function DebtorHistoryDialog({
  open,
  onOpenChange,
  debtorName,
  ssnLast4,
}: DebtorHistoryDialogProps) {
  const [relatedCases, setRelatedCases] = useState<DebtorCase[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (open && debtorName) {
      searchDebtorHistory();
    }
  }, [open, debtorName, ssnLast4]);

  const searchDebtorHistory = async () => {
    setIsLoading(true);
    try {
      let query = supabase
        .from("cases")
        .select(`
          id, case_number, debtor_name, debtor_ssn_last4, 
          debtor_address_line1, debtor_city, debtor_state, debtor_zip_code,
          debtor_phone, debtor_email, employer_name, employer_address, employer_phone,
          original_judgment_amount, judgment_date, status, archived_at, organization_id,
          organizations(name)
        `)
        .ilike("debtor_name", `%${debtorName}%`);

      if (ssnLast4) {
        query = query.or(`debtor_ssn_last4.eq.${ssnLast4}`);
      }

      const { data, error } = await query;

      if (error) throw error;
      setRelatedCases(data || []);
    } catch (error) {
      console.error("Error searching debtor history:", error);
      toast.error("Failed to search debtor history");
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text: string | null | undefined, label: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard`);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  // Get unique data points across all cases
  const allAddresses = [
    ...new Set(
      relatedCases
        .filter((c) => c.debtor_address_line1)
        .map((c) => `${c.debtor_address_line1}, ${c.debtor_city}, ${c.debtor_state} ${c.debtor_zip_code}`)
    ),
  ];

  const allEmployers = [
    ...new Set(relatedCases.filter((c) => c.employer_name).map((c) => c.employer_name)),
  ];

  const allPhones = [
    ...new Set(relatedCases.filter((c) => c.debtor_phone).map((c) => c.debtor_phone)),
  ];

  const allEmails = [
    ...new Set(relatedCases.filter((c) => c.debtor_email).map((c) => c.debtor_email)),
  ];

  const totalJudgmentValue = relatedCases.reduce(
    (sum, c) => sum + (c.original_judgment_amount || 0),
    0
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            Debtor History: {debtorName}
          </DialogTitle>
          <DialogDescription>
            Historical information compiled from {relatedCases.length} case(s)
            {ssnLast4 && ` • SSN: ***-**-${ssnLast4}`}
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          </div>
        ) : relatedCases.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <User className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No historical records found for this debtor</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Summary Stats */}
            <div className="grid grid-cols-3 gap-4">
              <Card>
                <CardContent className="pt-4">
                  <div className="text-2xl font-bold">{relatedCases.length}</div>
                  <p className="text-xs text-muted-foreground">Total Cases</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4">
                  <div className="text-2xl font-bold">{formatCurrency(totalJudgmentValue)}</div>
                  <p className="text-xs text-muted-foreground">Total Judgment Value</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4">
                  <div className="text-2xl font-bold">{allEmployers.length}</div>
                  <p className="text-xs text-muted-foreground">Known Employers</p>
                </CardContent>
              </Card>
            </div>

            <Separator />

            {/* Known Addresses */}
            {allAddresses.length > 0 && (
              <Card>
                <CardHeader className="py-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    Known Addresses ({allAddresses.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {allAddresses.map((addr, i) => (
                    <div key={i} className="flex items-center justify-between">
                      <span className="text-sm">{addr}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(addr, "Address")}
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Known Employers */}
            {allEmployers.length > 0 && (
              <Card>
                <CardHeader className="py-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Briefcase className="h-4 w-4" />
                    Known Employers ({allEmployers.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {relatedCases
                    .filter((c) => c.employer_name)
                    .map((c, i) => (
                      <div key={i} className="flex items-center justify-between border-b pb-2 last:border-0">
                        <div>
                          <div className="font-medium text-sm">{c.employer_name}</div>
                          {c.employer_address && (
                            <div className="text-xs text-muted-foreground">{c.employer_address}</div>
                          )}
                          {c.employer_phone && (
                            <div className="text-xs text-muted-foreground">{c.employer_phone}</div>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyToClipboard(c.employer_name, "Employer")}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                </CardContent>
              </Card>
            )}

            {/* Contact Information */}
            {(allPhones.length > 0 || allEmails.length > 0) && (
              <Card>
                <CardHeader className="py-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Phone className="h-4 w-4" />
                    Contact Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {allPhones.map((phone, i) => (
                    <div key={`phone-${i}`} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Phone className="h-3 w-3 text-muted-foreground" />
                        <span className="text-sm">{phone}</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(phone, "Phone")}
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                  {allEmails.map((email, i) => (
                    <div key={`email-${i}`} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Mail className="h-3 w-3 text-muted-foreground" />
                        <span className="text-sm">{email}</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(email, "Email")}
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            <Separator />

            {/* Case History */}
            <Card>
              <CardHeader className="py-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Case History
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {relatedCases.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                  >
                    <div>
                      <div className="font-medium text-sm">{c.case_number}</div>
                      <div className="text-xs text-muted-foreground">
                        {c.organizations?.name || "Unknown Client"} •{" "}
                        {format(new Date(c.judgment_date), "MMM d, yyyy")}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-medium">
                        {formatCurrency(c.original_judgment_amount)}
                      </div>
                      <Badge
                        variant={c.status === "archived" ? "secondary" : "outline"}
                        className="text-xs"
                      >
                        {c.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
