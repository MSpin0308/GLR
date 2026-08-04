import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const ACCURINT_CATALOG_NAME = "Manual Accurint Entry";

interface Employment {
  employer_name: string;
  start_date: string;
  end_date: string;
  address: string;
  job_title: string;
}

interface Address {
  address: string;
  start_date: string;
  end_date: string;
  resident_type: string;
}

interface Phone {
  number: string;
  type: string;
  last_seen: string;
}

interface Associate {
  name: string;
  relationship: string;
}

interface Business {
  business_name: string;
  role: string;
  state: string;
  filing_date: string;
}

interface Property {
  address: string;
  ownership_percent: number;
  assessed_value: number;
}

interface ManualAccurintEntryFormProps {
  caseId: string;
  onSuccess: () => void;
}

export function ManualAccurintEntryForm({ caseId, onSuccess }: ManualAccurintEntryFormProps) {
  const [loading, setLoading] = useState(false);
  const [costDollars, setCostDollars] = useState(5);
  const [billedAmount, setBilledAmount] = useState(15);

  const [employments, setEmployments] = useState<Employment[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [phones, setPhones] = useState<Phone[]>([]);
  const [emails, setEmails] = useState<string[]>([]);
  const [associates, setAssociates] = useState<Associate[]>([]);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);

  // Fetch cost catalog item for Accurint
  const { data: accurintCatalog } = useQuery({
    queryKey: ["cost-catalog-accurint"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cost_catalog")
        .select("id, name, our_cost_cents, bill_to_debtor_cents, bill_to_client_cents, default_amount_cents")
        .eq("name", ACCURINT_CATALOG_NAME)
        .single();
      if (error) return null;
      return data;
    },
  });

  // Set default costs from catalog when it loads
  useEffect(() => {
    if (accurintCatalog) {
      if (accurintCatalog.our_cost_cents) setCostDollars(accurintCatalog.our_cost_cents / 100);
      if (accurintCatalog.bill_to_client_cents) setBilledAmount(accurintCatalog.bill_to_client_cents / 100);
    }
  }, [accurintCatalog]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const source = 'manual_accurint';
      const allLeads = [];

      // Employment leads
      for (const emp of employments) {
        allLeads.push({
          case_id: caseId,
          lead_type: 'employment',
          source,
          confidence_score: 0.90,
          status: 'verified',
          data: emp,
        });
      }

      // Address leads
      for (const addr of addresses) {
        allLeads.push({
          case_id: caseId,
          lead_type: 'address',
          source,
          confidence_score: 0.90,
          status: 'verified',
          data: addr,
        });
      }

      // Phone leads
      for (const phone of phones) {
        allLeads.push({
          case_id: caseId,
          lead_type: 'phone',
          source,
          confidence_score: 0.90,
          status: 'verified',
          data: phone,
        });
      }

      // Email leads
      for (const email of emails) {
        allLeads.push({
          case_id: caseId,
          lead_type: 'email',
          source,
          confidence_score: 0.90,
          status: 'verified',
          data: { email },
        });
      }

      // Associate leads
      for (const assoc of associates) {
        allLeads.push({
          case_id: caseId,
          lead_type: 'associate',
          source,
          confidence_score: 0.90,
          status: 'verified',
          data: assoc,
        });
      }

      // Business leads
      for (const biz of businesses) {
        allLeads.push({
          case_id: caseId,
          lead_type: 'business',
          source,
          confidence_score: 0.90,
          status: 'verified',
          data: biz,
        });
      }

      // Property leads
      for (const prop of properties) {
        allLeads.push({
          case_id: caseId,
          lead_type: 'property',
          source,
          confidence_score: 0.90,
          status: 'verified',
          data: prop,
        });
      }

      // Insert all leads
      if (allLeads.length > 0) {
        const { error: leadsError } = await supabase
          .from('debtor_intelligence_leads')
          .insert(allLeads);

        if (leadsError) throw leadsError;
      }

      // Log research cost with cost_catalog_id
      const { data: userData } = await supabase.auth.getUser();
      
      // Get catalog ID
      let catalogId = null;
      const { data: catalogItem } = await supabase
        .from("cost_catalog")
        .select("id")
        .eq("name", ACCURINT_CATALOG_NAME)
        .single();
      if (catalogItem) catalogId = catalogItem.id;

      const { error: logError } = await supabase
        .from('debtor_research_log')
        .insert({
          case_id: caseId,
          research_type: 'accurint',
          performed_by: userData.user?.id || null,
          cost_dollars: costDollars,
          billable_to: 'client',
          billed_amount: billedAmount,
          results_summary: `Manual Accurint entry: ${allLeads.length} leads`,
          search_params: { manual_entry: true },
          cost_catalog_id: catalogId,
        });

      if (logError) throw logError;

      // Trigger intelligence analyzer for cross-checking
      await supabase.functions.invoke('intelligence-analyzer', {
        body: { case_id: caseId }
      });

      toast.success(`Accurint results saved! ${allLeads.length} leads added.`);
      onSuccess();
    } catch (error: any) {
      console.error('Error saving Accurint results:', error);
      toast.error(error.message || 'Failed to save results');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Accurint/LexisNexis - Manual Entry</CardTitle>
          <CardDescription>Enter results from Accurint/LexisNexis lookup</CardDescription>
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
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="employment" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="employment">Employment</TabsTrigger>
          <TabsTrigger value="addresses">Addresses</TabsTrigger>
          <TabsTrigger value="contacts">Contacts</TabsTrigger>
          <TabsTrigger value="assets">Assets</TabsTrigger>
        </TabsList>

        <TabsContent value="employment" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Employment History
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setEmployments([...employments, {
                    employer_name: '',
                    start_date: '',
                    end_date: '',
                    address: '',
                    job_title: ''
                  }])}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Employment
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {employments.map((emp, idx) => (
                <div key={idx} className="grid grid-cols-2 gap-3 p-4 border rounded-lg relative">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute top-2 right-2"
                    onClick={() => setEmployments(employments.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                  <div className="col-span-2">
                    <Label>Employer Name</Label>
                    <Input
                      value={emp.employer_name}
                      onChange={(e) => {
                        const updated = [...employments];
                        updated[idx].employer_name = e.target.value;
                        setEmployments(updated);
                      }}
                    />
                  </div>
                  <div>
                    <Label>Start Date</Label>
                    <Input
                      type="date"
                      value={emp.start_date}
                      onChange={(e) => {
                        const updated = [...employments];
                        updated[idx].start_date = e.target.value;
                        setEmployments(updated);
                      }}
                    />
                  </div>
                  <div>
                    <Label>End Date</Label>
                    <Input
                      type="date"
                      value={emp.end_date}
                      onChange={(e) => {
                        const updated = [...employments];
                        updated[idx].end_date = e.target.value;
                        setEmployments(updated);
                      }}
                    />
                  </div>
                  <div>
                    <Label>Address</Label>
                    <Input
                      value={emp.address}
                      onChange={(e) => {
                        const updated = [...employments];
                        updated[idx].address = e.target.value;
                        setEmployments(updated);
                      }}
                    />
                  </div>
                  <div>
                    <Label>Job Title</Label>
                    <Input
                      value={emp.job_title}
                      onChange={(e) => {
                        const updated = [...employments];
                        updated[idx].job_title = e.target.value;
                        setEmployments(updated);
                      }}
                    />
                  </div>
                </div>
              ))}
              {employments.length === 0 && (
                <p className="text-muted-foreground text-center py-4">No employment history added yet</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="addresses" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Address History
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setAddresses([...addresses, {
                    address: '',
                    start_date: '',
                    end_date: '',
                    resident_type: 'unknown'
                  }])}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Address
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {addresses.map((addr, idx) => (
                <div key={idx} className="grid grid-cols-2 gap-3 p-4 border rounded-lg relative">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute top-2 right-2"
                    onClick={() => setAddresses(addresses.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                  <div className="col-span-2">
                    <Label>Address</Label>
                    <Input
                      value={addr.address}
                      onChange={(e) => {
                        const updated = [...addresses];
                        updated[idx].address = e.target.value;
                        setAddresses(updated);
                      }}
                    />
                  </div>
                  <div>
                    <Label>Start Date</Label>
                    <Input
                      type="date"
                      value={addr.start_date}
                      onChange={(e) => {
                        const updated = [...addresses];
                        updated[idx].start_date = e.target.value;
                        setAddresses(updated);
                      }}
                    />
                  </div>
                  <div>
                    <Label>End Date</Label>
                    <Input
                      type="date"
                      value={addr.end_date}
                      onChange={(e) => {
                        const updated = [...addresses];
                        updated[idx].end_date = e.target.value;
                        setAddresses(updated);
                      }}
                    />
                  </div>
                  <div className="col-span-2">
                    <Label>Resident Type</Label>
                    <Select
                      value={addr.resident_type}
                      onValueChange={(v) => {
                        const updated = [...addresses];
                        updated[idx].resident_type = v;
                        setAddresses(updated);
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="owner">Owner</SelectItem>
                        <SelectItem value="renter">Renter</SelectItem>
                        <SelectItem value="relative">Relative</SelectItem>
                        <SelectItem value="unknown">Unknown</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              ))}
              {addresses.length === 0 && (
                <p className="text-muted-foreground text-center py-4">No addresses added yet</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="contacts" className="space-y-4">
          {/* Phones */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Phone Numbers
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setPhones([...phones, { number: '', type: 'mobile', last_seen: '' }])}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Phone
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {phones.map((phone, idx) => (
                <div key={idx} className="grid grid-cols-3 gap-3 p-4 border rounded-lg relative">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute top-2 right-2"
                    onClick={() => setPhones(phones.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                  <div>
                    <Label>Number</Label>
                    <Input
                      value={phone.number}
                      onChange={(e) => {
                        const updated = [...phones];
                        updated[idx].number = e.target.value;
                        setPhones(updated);
                      }}
                    />
                  </div>
                  <div>
                    <Label>Type</Label>
                    <Select
                      value={phone.type}
                      onValueChange={(v) => {
                        const updated = [...phones];
                        updated[idx].type = v;
                        setPhones(updated);
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mobile">Mobile</SelectItem>
                        <SelectItem value="landline">Landline</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Last Seen</Label>
                    <Input
                      type="date"
                      value={phone.last_seen}
                      onChange={(e) => {
                        const updated = [...phones];
                        updated[idx].last_seen = e.target.value;
                        setPhones(updated);
                      }}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Emails */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Email Addresses
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setEmails([...emails, ''])}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Email
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {emails.map((email, idx) => (
                <div key={idx} className="flex gap-2">
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      const updated = [...emails];
                      updated[idx] = e.target.value;
                      setEmails(updated);
                    }}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setEmails(emails.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Associates */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Known Associates
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setAssociates([...associates, { name: '', relationship: '' }])}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Associate
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {associates.map((assoc, idx) => (
                <div key={idx} className="grid grid-cols-2 gap-3 p-4 border rounded-lg relative">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute top-2 right-2"
                    onClick={() => setAssociates(associates.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                  <div>
                    <Label>Name</Label>
                    <Input
                      value={assoc.name}
                      onChange={(e) => {
                        const updated = [...associates];
                        updated[idx].name = e.target.value;
                        setAssociates(updated);
                      }}
                    />
                  </div>
                  <div>
                    <Label>Relationship</Label>
                    <Input
                      placeholder="e.g., spouse, family, roommate"
                      value={assoc.relationship}
                      onChange={(e) => {
                        const updated = [...associates];
                        updated[idx].relationship = e.target.value;
                        setAssociates(updated);
                      }}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="assets" className="space-y-4">
          {/* Businesses */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Business Entities
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setBusinesses([...businesses, {
                    business_name: '',
                    role: '',
                    state: '',
                    filing_date: ''
                  }])}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Business
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {businesses.map((biz, idx) => (
                <div key={idx} className="grid grid-cols-2 gap-3 p-4 border rounded-lg relative">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute top-2 right-2"
                    onClick={() => setBusinesses(businesses.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                  <div>
                    <Label>Business Name</Label>
                    <Input
                      value={biz.business_name}
                      onChange={(e) => {
                        const updated = [...businesses];
                        updated[idx].business_name = e.target.value;
                        setBusinesses(updated);
                      }}
                    />
                  </div>
                  <div>
                    <Label>Role</Label>
                    <Input
                      placeholder="e.g., owner, member, officer"
                      value={biz.role}
                      onChange={(e) => {
                        const updated = [...businesses];
                        updated[idx].role = e.target.value;
                        setBusinesses(updated);
                      }}
                    />
                  </div>
                  <div>
                    <Label>State</Label>
                    <Input
                      value={biz.state}
                      onChange={(e) => {
                        const updated = [...businesses];
                        updated[idx].state = e.target.value;
                        setBusinesses(updated);
                      }}
                    />
                  </div>
                  <div>
                    <Label>Filing Date</Label>
                    <Input
                      type="date"
                      value={biz.filing_date}
                      onChange={(e) => {
                        const updated = [...businesses];
                        updated[idx].filing_date = e.target.value;
                        setBusinesses(updated);
                      }}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Property */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Property Ownership
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setProperties([...properties, {
                    address: '',
                    ownership_percent: 100,
                    assessed_value: 0
                  }])}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Property
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {properties.map((prop, idx) => (
                <div key={idx} className="grid grid-cols-3 gap-3 p-4 border rounded-lg relative">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute top-2 right-2"
                    onClick={() => setProperties(properties.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                  <div className="col-span-3">
                    <Label>Address</Label>
                    <Input
                      value={prop.address}
                      onChange={(e) => {
                        const updated = [...properties];
                        updated[idx].address = e.target.value;
                        setProperties(updated);
                      }}
                    />
                  </div>
                  <div>
                    <Label>Ownership %</Label>
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      value={prop.ownership_percent}
                      onChange={(e) => {
                        const updated = [...properties];
                        updated[idx].ownership_percent = parseInt(e.target.value);
                        setProperties(updated);
                      }}
                    />
                  </div>
                  <div className="col-span-2">
                    <Label>Assessed Value ($)</Label>
                    <Input
                      type="number"
                      min="0"
                      value={prop.assessed_value}
                      onChange={(e) => {
                        const updated = [...properties];
                        updated[idx].assessed_value = parseInt(e.target.value);
                        setProperties(updated);
                      }}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="flex justify-end gap-3">
        <Button type="submit" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            'Save All Results'
          )}
        </Button>
      </div>
    </form>
  );
}
