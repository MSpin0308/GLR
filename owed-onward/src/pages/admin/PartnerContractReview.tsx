import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { FileText, Send, CheckCircle, Eye, Users, Info } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface PendingPartner {
  id: string;
  name: string;
  contact_email: string;
  partner_type: 'client' | 'referral' | 'both';
  contract_type: string | null;
  created_at: string;
  created_by: string;
}

export default function PartnerContractReview() {
  const navigate = useNavigate();
  const [partners, setPartners] = useState<PendingPartner[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPartner, setSelectedPartner] = useState<PendingPartner | null>(null);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetchPendingPartners();
  }, []);

  const fetchPendingPartners = async () => {
    try {
      // Fetch organizations that are partners but don't have signed contracts yet
      const { data, error } = await supabase
        .from("organizations")
        .select("id, name, contact_email, partner_type, contract_type, created_at, created_by")
        .eq("is_partner", true)
        .is("master_agreement_document_id", null)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setPartners((data || []) as PendingPartner[]);
    } catch (error: any) {
      console.error("Error fetching pending partners:", error);
      toast.error("Failed to load pending partners");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateContracts = async (partner: PendingPartner) => {
    setGenerating(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const contractsToGenerate: { type: string; documentType: string; label: string }[] = [];

      // Determine which contracts to generate based on partner_type
      if (partner.partner_type === 'client' || partner.partner_type === 'both') {
        contractsToGenerate.push({
          type: 'master_agreement',
          documentType: 'master_contingency_contract',
          label: 'Master Assignment Agreement'
        });
      }
      
      if (partner.partner_type === 'referral' || partner.partner_type === 'both') {
        contractsToGenerate.push({
          type: 'referral_agreement',
          documentType: 'referral_agreement',
          label: 'Partner Referral Agreement'
        });
      }

      // Track successes and failures
      const results: { contract: string; success: boolean; error?: string }[] = [];

      // Generate each required contract
      for (const contract of contractsToGenerate) {
        // Find template by document_type instead of name
        const { data: template, error: templateError } = await supabase
          .from('document_templates')
          .select('id, name')
          .eq('document_type', contract.documentType)
          .eq('is_active', true)
          .maybeSingle();

        if (templateError || !template) {
          results.push({
            contract: contract.label,
            success: false,
            error: `No active template found for document type "${contract.documentType}"`
          });
          continue;
        }

        // Generate document
        const { error: generateError } = await supabase.functions.invoke('generate-document', {
          body: {
            template_id: template.id,
            organization_id: partner.id,
            document_type: contract.documentType
          }
        });

        if (generateError) {
          results.push({
            contract: contract.label,
            success: false,
            error: generateError.message
          });
        } else {
          results.push({
            contract: contract.label,
            success: true
          });
        }
      }

      // Check results and show appropriate messages
      const successes = results.filter(r => r.success);
      const failures = results.filter(r => !r.success);

      // Show failure messages first
      failures.forEach(f => {
        toast.error(`${f.contract}: ${f.error}`);
      });

      // Only proceed with notification if at least one contract succeeded
      if (successes.length > 0) {
        // Send notification to partner
        const { error: notifError } = await supabase
          .from('notifications')
          .insert({
            user_id: partner.created_by,
            event_type: 'partner_contract_ready',
            subject: `Partner Agreement Ready for Signature - ${partner.name}`,
            body: `Your partner agreement${successes.length > 1 ? 's are' : ' is'} ready for review and signature.\n\n${
              successes.length > 1
                ? `You will need to sign:\n${successes.map(s => `• ${s.contract}`).join('\n')}`
                : `Please review and sign the ${successes[0].contract}.`
            }\n\nSign now: ${window.location.origin}/creditor/contracts`,
            channel: 'email',
            recipient_email: partner.contact_email,
            status: 'pending',
            metadata: {
              organization_id: partner.id,
              partner_type: partner.partner_type,
              contracts_generated: successes.map(s => s.contract),
              contracts_failed: failures.map(f => f.contract)
            }
          });

        if (notifError) {
          console.error("Error sending notification:", notifError);
          toast.error("Contracts generated but failed to send notification");
        } else if (failures.length === 0) {
          toast.success(`All partner contracts generated and sent to ${partner.name}`);
        } else {
          toast.warning(`${successes.length} of ${contractsToGenerate.length} contracts generated and sent to ${partner.name}`);
        }
      }

      setSelectedPartner(null);
      fetchPendingPartners(); // Refresh list
    } catch (error: any) {
      console.error("Error generating contracts:", error);
      toast.error(error.message || "Failed to generate contracts");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        {/* Partner Flow Explanation */}
        <Alert>
          <Info className="h-4 w-4" />
          <AlertTitle>Partner Onboarding Flow</AlertTitle>
          <AlertDescription className="text-sm space-y-1">
            <p><strong>1. Application Approved</strong> → Partner organization created (Lead Intake Hub)</p>
            <p><strong>2. Generate Contracts</strong> → Partner receives email with agreement links (this page)</p>
            <p><strong>3. Partner Signs</strong> → Partner creates account (if needed) and signs agreements</p>
            <p><strong>4. Submit Cases</strong> → Partner can now submit cases which appear in Onboarding Pipeline with "Partner" badge</p>
          </AlertDescription>
        </Alert>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              <CardTitle>Partner Contract Generation</CardTitle>
            </div>
            <CardDescription>
              Generate and send partner agreements for approved partners
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8 text-muted-foreground">Loading pending partners...</div>
            ) : partners.length === 0 ? (
              <div className="text-center py-8">
                <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">No pending partner contracts</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Partner Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Partner Type</TableHead>
                    <TableHead>Contracts Needed</TableHead>
                    <TableHead>Approved</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {partners.map((partner) => (
                    <TableRow key={partner.id}>
                      <TableCell className="font-medium">{partner.name}</TableCell>
                      <TableCell>{partner.contact_email}</TableCell>
                      <TableCell>
                        <Badge variant={
                          partner.partner_type === 'both' ? 'default' :
                          partner.partner_type === 'client' ? 'secondary' : 'outline'
                        }>
                          {partner.partner_type}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {partner.partner_type === 'both' ? 'Both Agreements' :
                         partner.partner_type === 'client' ? 'Master Agreement' :
                         'Referral Agreement'}
                      </TableCell>
                      <TableCell>
                        {new Date(partner.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          onClick={() => setSelectedPartner(partner)}
                        >
                          <FileText className="h-4 w-4 mr-1" />
                          Generate Contracts
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Confirmation Dialog */}
        <Dialog open={!!selectedPartner} onOpenChange={() => setSelectedPartner(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Generate Partner Contracts</DialogTitle>
              <DialogDescription>
                Generate and send partner agreements for signature
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="bg-muted p-4 rounded">
                <div className="text-sm space-y-2">
                  <p><strong>Partner:</strong> {selectedPartner?.name}</p>
                  <p><strong>Email:</strong> {selectedPartner?.contact_email}</p>
                  <p><strong>Partner Type:</strong> {selectedPartner?.partner_type}</p>
                </div>
              </div>
              <div className="bg-blue-50 border border-blue-200 p-3 rounded text-sm">
                <p className="text-blue-900 font-medium mb-2">Contracts to generate:</p>
                <ul className="list-disc list-inside space-y-1 text-blue-800">
                  {(selectedPartner?.partner_type === 'client' || selectedPartner?.partner_type === 'both') && (
                    <li>Master Assignment Agreement (for case submissions)</li>
                  )}
                  {(selectedPartner?.partner_type === 'referral' || selectedPartner?.partner_type === 'both') && (
                    <li>Partner Referral Agreement (for referral commissions)</li>
                  )}
                </ul>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setSelectedPartner(null)} disabled={generating}>
                Cancel
              </Button>
              <Button onClick={() => handleGenerateContracts(selectedPartner!)} disabled={generating}>
                <CheckCircle className="h-4 w-4 mr-2" />
                {generating ? "Generating..." : "Generate & Send"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
