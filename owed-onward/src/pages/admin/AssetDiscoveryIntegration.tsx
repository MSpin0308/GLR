import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Import, Briefcase, MapPin, Building2, DollarSign } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface IntelligenceLead {
  id: string;
  lead_type: string;
  source: string;
  confidence_score: number;
  status: string;
  data: any;
  created_at: string;
}

interface AssetDiscoveryIntegrationProps {
  caseId: string;
  onImportComplete: () => void;
}

export function AssetDiscoveryIntegration({ caseId, onImportComplete }: AssetDiscoveryIntegrationProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [leads, setLeads] = useState<IntelligenceLead[]>([]);
  const [selectedLeads, setSelectedLeads] = useState<string[]>([]);

  const loadVerifiedLeads = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('debtor_intelligence_leads')
        .select('*')
        .eq('case_id', caseId)
        .eq('status', 'verified')
        .gte('confidence_score', 0.85)
        .order('confidence_score', { ascending: false });

      if (error) throw error;
      setLeads(data || []);
    } catch (error: any) {
      toast.error(error.message || 'Failed to load leads');
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async () => {
    setLoading(true);
    try {
      const leadsToImport = leads.filter(l => selectedLeads.includes(l.id));
      
      for (const lead of leadsToImport) {
        if (lead.lead_type === 'employment') {
          // Create employer in Rolodex if needed
          let employerOrgId = lead.data?.employer_org_id;
          
          if (!employerOrgId && lead.data?.employer_name) {
            const { data: existingOrg } = await supabase
              .from('rolodex_organizations')
              .select('id')
              .eq('legal_name', lead.data.employer_name)
              .eq('org_type', 'employer')
              .maybeSingle();

            if (existingOrg) {
              employerOrgId = existingOrg.id;
            } else {
              const { data: newOrg, error: orgError } = await supabase
                .from('rolodex_organizations')
                .insert({
                  legal_name: lead.data.employer_name,
                  display_name: lead.data.employer_name,
                  org_type: 'employer',
                  data_quality_score: lead.confidence_score,
                })
                .select()
                .single();

              if (orgError) throw orgError;
              employerOrgId = newOrg.id;

              // Add address if available
              if (lead.data.address) {
                await supabase
                  .from('rolodex_contact_methods')
                  .insert({
                    owner_type: 'organization',
                    owner_id: employerOrgId,
                    method_type: 'address',
                    value: lead.data.address,
                    is_primary: true,
                  });
              }
            }

            // Create role link
            await supabase
              .from('rolodex_org_roles')
              .insert({
                organization_id: employerOrgId,
                role: 'employer_of',
                related_type: 'case',
                related_id: caseId,
              });
          }
        }

        if (lead.lead_type === 'bank') {
          // Create bank in Rolodex if needed
          let bankOrgId = lead.data?.bank_org_id;
          
          if (!bankOrgId && lead.data?.bank_name) {
            const { data: existingOrg } = await supabase
              .from('rolodex_organizations')
              .select('id')
              .eq('legal_name', lead.data.bank_name)
              .eq('org_type', 'bank')
              .maybeSingle();

            if (existingOrg) {
              bankOrgId = existingOrg.id;
            } else {
              const { data: newOrg, error: orgError } = await supabase
                .from('rolodex_organizations')
                .insert({
                  legal_name: lead.data.bank_name,
                  display_name: lead.data.bank_name,
                  org_type: 'bank',
                  data_quality_score: lead.confidence_score,
                })
                .select()
                .single();

              if (orgError) throw orgError;
              bankOrgId = newOrg.id;
            }

            // Create role link
            await supabase
              .from('rolodex_org_roles')
              .insert({
                organization_id: bankOrgId,
                role: 'bank_for',
                related_type: 'case',
                related_id: caseId,
              });
          }
        }
      }

      toast.success(`Imported ${selectedLeads.length} leads to Asset Discovery`);
      setOpen(false);
      onImportComplete();
    } catch (error: any) {
      console.error('Import error:', error);
      toast.error(error.message || 'Failed to import leads');
    } finally {
      setLoading(false);
    }
  };

  const getLeadIcon = (type: string) => {
    switch (type) {
      case 'employment':
        return <Briefcase className="h-4 w-4" />;
      case 'address':
        return <MapPin className="h-4 w-4" />;
      case 'business':
        return <Building2 className="h-4 w-4" />;
      case 'bank':
        return <DollarSign className="h-4 w-4" />;
      default:
        return null;
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button onClick={loadVerifiedLeads}>
          <Import className="mr-2 h-4 w-4" />
          Import from Intelligence
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Import Verified Intelligence Leads</DialogTitle>
          <DialogDescription>
            Select verified leads (confidence ≥85%) to add to Asset Discovery
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="text-center py-8 text-muted-foreground">Loading leads...</div>
        ) : leads.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <p>No verified leads found</p>
            <p className="text-sm mt-2">Run OSINT searches or verify leads to import them here</p>
          </div>
        ) : (
          <div className="space-y-3">
            {leads.map((lead) => (
              <Card key={lead.id} className="cursor-pointer hover:bg-accent/50">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <Checkbox
                      checked={selectedLeads.includes(lead.id)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setSelectedLeads([...selectedLeads, lead.id]);
                        } else {
                          setSelectedLeads(selectedLeads.filter(id => id !== lead.id));
                        }
                      }}
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        {getLeadIcon(lead.lead_type)}
                        <Badge variant="outline" className="capitalize">
                          {lead.lead_type}
                        </Badge>
                        <Badge variant="secondary">
                          {(lead.confidence_score * 100).toFixed(0)}% confidence
                        </Badge>
                      </div>
                      <p className="font-medium">
                        {lead.lead_type === 'employment' && lead.data?.employer_name}
                        {lead.lead_type === 'address' && lead.data?.address}
                        {lead.lead_type === 'bank' && lead.data?.bank_name}
                        {lead.lead_type === 'business' && lead.data?.business_name}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Source: {lead.source} • {new Date(lead.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleImport}
            disabled={loading || selectedLeads.length === 0}
          >
            Import {selectedLeads.length} Lead{selectedLeads.length !== 1 ? 's' : ''}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
