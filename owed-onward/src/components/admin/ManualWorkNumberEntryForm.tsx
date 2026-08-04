import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { RolodexAutocomplete } from "@/components/rolodex/RolodexAutocomplete";

const WORK_NUMBER_CATALOG_NAME = "Work Number Verification";

interface ManualWorkNumberEntryFormProps {
  caseId: string;
  onSuccess: () => void;
}

export function ManualWorkNumberEntryForm({ caseId, onSuccess }: ManualWorkNumberEntryFormProps) {
  const [loading, setLoading] = useState(false);
  const [employerName, setEmployerName] = useState('');
  const [employerAddress, setEmployerAddress] = useState('');
  const [employmentStatus, setEmploymentStatus] = useState<'active' | 'inactive'>('active');
  const [hireDate, setHireDate] = useState('');
  const [terminationDate, setTerminationDate] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [costDollars, setCostDollars] = useState(40);
  const [billedAmount, setBilledAmount] = useState(75);
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null);

  // Fetch cost catalog item for Work Number
  const { data: workNumberCatalog } = useQuery({
    queryKey: ["cost-catalog-work-number"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cost_catalog")
        .select("id, name, our_cost_cents, bill_to_debtor_cents, default_amount_cents")
        .eq("name", WORK_NUMBER_CATALOG_NAME)
        .single();
      if (error) return null;
      return data;
    },
  });

  // Set default costs from catalog when it loads
  useEffect(() => {
    if (workNumberCatalog) {
      if (workNumberCatalog.our_cost_cents) setCostDollars(workNumberCatalog.our_cost_cents / 100);
      if (workNumberCatalog.bill_to_debtor_cents) setBilledAmount(workNumberCatalog.bill_to_debtor_cents / 100);
    }
  }, [workNumberCatalog]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      let employerOrgId = selectedOrgId;

      // If employer doesn't exist in Rolodex, create it
      if (!employerOrgId && employerName) {
        const { data: newOrg, error: orgError } = await supabase
          .from('rolodex_organizations')
          .insert({
            legal_name: employerName,
            display_name: employerName,
            org_type: 'employer',
            data_quality_score: 0.9,
          })
          .select()
          .single();

        if (orgError) throw orgError;
        employerOrgId = newOrg.id;

        // Add address as contact method if provided
        if (employerAddress) {
          await supabase
            .from('rolodex_contact_methods')
            .insert({
              owner_type: 'organization',
              owner_id: employerOrgId,
              method_type: 'address',
              value: employerAddress,
              is_primary: true,
            });
        }
      }

      // Create employment lead
      const { error: leadError } = await supabase
        .from('debtor_intelligence_leads')
        .insert({
          case_id: caseId,
          lead_type: 'employment',
          source: 'manual_work_number',
          confidence_score: 1.0,
          status: 'verified',
          data: {
            employer_name: employerName,
            employer_address: employerAddress,
            employment_status: employmentStatus,
            hire_date: hireDate,
            termination_date: terminationDate || null,
            job_title: jobTitle,
            employer_org_id: employerOrgId,
          },
        });

      if (leadError) throw leadError;

      // Create Rolodex role link if we have an org
      if (employerOrgId) {
        await supabase
          .from('rolodex_org_roles')
          .insert({
            organization_id: employerOrgId,
            role: 'employer_of',
            related_type: 'case',
            related_id: caseId,
          });
      }

      // Log research cost (billable to DEBTOR for Work Number) with cost_catalog_id
      const { data: userData } = await supabase.auth.getUser();
      
      // Get catalog ID
      let catalogId = null;
      const { data: catalogItem } = await supabase
        .from("cost_catalog")
        .select("id")
        .eq("name", WORK_NUMBER_CATALOG_NAME)
        .single();
      if (catalogItem) catalogId = catalogItem.id;

      const { error: logError } = await supabase
        .from('debtor_research_log')
        .insert({
          case_id: caseId,
          research_type: 'work_number',
          performed_by: userData.user?.id || null,
          cost_dollars: costDollars,
          billable_to: 'debtor',
          billed_amount: billedAmount,
          results_summary: `Work Number verification: ${employerName}`,
          search_params: {
            employer: employerName,
            status: employmentStatus,
          },
          cost_catalog_id: catalogId,
        });

      if (logError) throw logError;

      // Trigger intelligence analyzer
      await supabase.functions.invoke('intelligence-analyzer', {
        body: { case_id: caseId }
      });

      toast.success('Work Number results saved!');
      onSuccess();
    } catch (error: any) {
      console.error('Error saving Work Number results:', error);
      toast.error(error.message || 'Failed to save results');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>The Work Number - Employment Verification</CardTitle>
          <CardDescription>Enter verified employment details from Work Number</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Cost to You ($)</Label>
              <Input
                type="number"
                step="0.01"
                value={costDollars}
                onChange={(e) => setCostDollars(parseFloat(e.target.value))}
              />
            </div>
            <div>
              <Label>Amount to Bill ($)</Label>
              <Input
                type="number"
                step="0.01"
                value={billedAmount}
                onChange={(e) => setBilledAmount(parseFloat(e.target.value))}
              />
              <p className="text-xs text-muted-foreground mt-1">Billable to debtor (recovered from collections)</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Employment Information</CardTitle>
          <CardDescription>Verified employment details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Employer Name</Label>
            <RolodexAutocomplete
              type="employer"
              onSelect={(org) => {
                setSelectedOrgId(org.id);
                setEmployerName(org.display_name || org.legal_name);
                // Get primary address from contact methods
                const primaryAddress = org.contact_methods?.find(
                  cm => cm.method_type === 'address' && cm.is_primary
                );
                setEmployerAddress(primaryAddress?.value || '');
              }}
              placeholder="Search or enter employer name..."
            />
            {!selectedOrgId && (
              <Input
                className="mt-2"
                placeholder="Or type new employer name"
                value={employerName}
                onChange={(e) => setEmployerName(e.target.value)}
              />
            )}
          </div>

          <div>
            <Label>Employer Address</Label>
            <Input
              value={employerAddress}
              onChange={(e) => setEmployerAddress(e.target.value)}
            />
          </div>

          <div>
            <Label>Employment Status</Label>
            <Select value={employmentStatus} onValueChange={(v: 'active' | 'inactive') => setEmploymentStatus(v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Hire Date</Label>
              <Input
                type="date"
                value={hireDate}
                onChange={(e) => setHireDate(e.target.value)}
              />
            </div>
            <div>
              <Label>Termination Date (if applicable)</Label>
              <Input
                type="date"
                value={terminationDate}
                onChange={(e) => setTerminationDate(e.target.value)}
                disabled={employmentStatus === 'active'}
              />
            </div>
          </div>

          <div>
            <Label>Job Title</Label>
            <Input
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={loading || !employerName}>
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            'Save Employment Verification'
          )}
        </Button>
      </div>
    </form>
  );
}