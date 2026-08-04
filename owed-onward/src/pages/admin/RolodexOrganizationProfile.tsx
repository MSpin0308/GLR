import * as React from "react";
import { useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useOrganizationRole } from "@/hooks/useOrganizationRole";

import { DashboardLayout } from "@/components/dashboard/DashboardLayout";

import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

import { Edit, Trash, Plus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { TagEditor } from "@/components/rolodex/TagEditor";

import type {
  RolodexOrganization,
  RolodexContactMethod,
  RolodexContact,
  RolodexDepartment,
  OrgType,
} from "@/types/rolodex_types_uuid";

// ----------------------------- Helpers -----------------------------
function qualityVariant(score: number) {
  if (score >= 71) return "success";
  if (score >= 41) return "warning";
  return "destructive";
}

function lastVerifiedLabel(cm?: RolodexContactMethod) {
  const ts = cm?.last_verified_at ?? null;
  if (!ts) return "Unverified";
  const days = Math.floor((Date.now() - new Date(ts).getTime()) / 86400000);
  return `${days}d ago`;
}

// ----------------------------- Queries -----------------------------
async function fetchOrganization(id: string): Promise<any> {
  // Fetch organization without joins (polymorphic relationships don't work with joins)
  const { data: org, error: orgErr } = await supabase
    .from("rolodex_organizations")
    .select("*")
    .eq("id", id)
    .single();
  if (orgErr) throw orgErr;

  // Fetch jurisdiction separately
  let jurisdiction = null;
  if (org.jurisdiction_id) {
    const { data: jurData } = await supabase
      .from("rolodex_jurisdictions")
      .select("id, state, county, city")
      .eq("id", org.jurisdiction_id)
      .single();
    jurisdiction = jurData;
  }

  // Fetch contact methods separately (polymorphic)
  const { data: contactMethods } = await supabase
    .from("rolodex_contact_methods")
    .select("*")
    .eq("owner_type", "organization")
    .eq("owner_id", id);

  // Fetch tag links separately (polymorphic)
  const { data: tagLinks } = await supabase
    .from("rolodex_tag_links")
    .select("tag_id")
    .eq("owner_type", "organization")
    .eq("owner_id", id);

  // Fetch tag labels
  let tagLinksWithLabels: { tag: { label: string } }[] = [];
  if (tagLinks && tagLinks.length > 0) {
    const tagIds = tagLinks.map((tl) => tl.tag_id);
    const { data: tags } = await supabase
      .from("rolodex_tags")
      .select("id, label")
      .in("id", tagIds);
    
    const tagMap: Record<string, string> = {};
    (tags || []).forEach((t) => { tagMap[t.id] = t.label; });
    tagLinksWithLabels = tagLinks.map((tl) => ({ tag: { label: tagMap[tl.tag_id] || "" } }));
  }

  return {
    ...org,
    jurisdiction,
    contact_methods: contactMethods || [],
    tag_links: tagLinksWithLabels,
  } as any;
}

async function fetchPeople(orgId: string) {
  const { data, error } = await supabase
    .from("rolodex_contacts")
    .select("*")
    .eq("organization_id", orgId)
    .order("full_name", { ascending: true });
  if (error) throw error;
  return (data ?? []) as any;
}

async function fetchDepartments(orgId: string) {
  const { data, error } = await supabase
    .from("rolodex_departments")
    .select("*")
    .eq("organization_id", orgId)
    .order("name", { ascending: true });
  if (error) throw error;
  return (data ?? []) as any;
}

async function fetchLinkedCases(orgId: string) {
  const { data, error } = await supabase
    .from("rolodex_org_roles")
    .select(
      `
      id, role, related_id,
      cases!inner (
        id, case_number, debtor_name, judgment_date
      )
    `
    )
    .eq("organization_id", orgId)
    .eq("related_type", "case")
    .order("role", { ascending: true });
  if (error) throw error;
  return data as any;
}

// ----------------------------- Page -----------------------------
export default function RolodexOrganizationProfile() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const { role } = useOrganizationRole();

  const { data: org, isLoading, error } = useQuery({
    queryKey: ["rolodex-org", id],
    queryFn: () => fetchOrganization(id!),
    enabled: !!id,
  });

  const { data: people } = useQuery({
    queryKey: ["rolodex-people", id],
    queryFn: () => fetchPeople(id!),
    enabled: !!id,
  });

  const { data: departments } = useQuery({
    queryKey: ["rolodex-depts", id],
    queryFn: () => fetchDepartments(id!),
    enabled: !!id,
  });

  const { data: links } = useQuery({
    queryKey: ["rolodex-links", id],
    queryFn: () => fetchLinkedCases(id!),
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <DashboardLayout userRole="admin">
        <div className="flex items-center justify-center py-20 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin mr-2" />
          Loading organization…
        </div>
      </DashboardLayout>
    );
  }

  if (error || !org) {
    return (
      <DashboardLayout userRole="admin">
        <div className="text-destructive py-10">
          {(error as any)?.message || "Organization not found."}
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout userRole="admin">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">
            {org.display_name || org.legal_name}
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage details, contacts, departments, and linked cases.
          </p>
        </div>
        <Badge variant={qualityVariant(org.data_quality_score) as any}>
          Quality: {org.data_quality_score}
        </Badge>
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="contacts">Contact Methods</TabsTrigger>
          <TabsTrigger value="people">People</TabsTrigger>
          <TabsTrigger value="departments">Departments</TabsTrigger>
          <TabsTrigger value="cases">Cases Linked</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <OverviewTab org={org} onSaved={() => qc.invalidateQueries({ queryKey: ["rolodex-org", id] })} />
        </TabsContent>

        <TabsContent value="contacts">
          <ContactMethodsTab
            orgId={org.id}
            methods={org.contact_methods || []}
            onChanged={() => qc.invalidateQueries({ queryKey: ["rolodex-org", id] })}
          />
        </TabsContent>

        <TabsContent value="people">
          <PeopleTab
            orgId={org.id}
            rows={people || []}
            onChanged={() => qc.invalidateQueries({ queryKey: ["rolodex-people", id] })}
          />
        </TabsContent>

        <TabsContent value="departments">
          <DepartmentsTab
            orgId={org.id}
            rows={departments || []}
            onChanged={() => qc.invalidateQueries({ queryKey: ["rolodex-depts", id] })}
          />
        </TabsContent>

        <TabsContent value="cases">
          <CasesLinkedTab rows={links || []} />
        </TabsContent>
      </Tabs>
    </DashboardLayout>
  );
}

// ----------------------------- Overview Tab -----------------------------
function OverviewTab({
  org,
  onSaved,
}: {
  org: RolodexOrganization & {
    jurisdiction: { id: string; state: string | null; county: string | null; city: string | null } | null;
  };
  onSaved: () => void;
}) {
  const [legalName, setLegalName] = React.useState(org.legal_name);
  const [displayName, setDisplayName] = React.useState(org.display_name ?? "");
  const [orgType, setOrgType] = React.useState<OrgType>(org.org_type);
  const [ein, setEin] = React.useState(org.ein ?? "");
  const [website, setWebsite] = React.useState(org.website ?? "");
  const [notes, setNotes] = React.useState(org.notes ?? "");

  const [jurState, setJurState] = React.useState(org.jurisdiction?.state ?? "");
  const [jurCounty, setJurCounty] = React.useState(org.jurisdiction?.county ?? "");
  const [jurCity, setJurCity] = React.useState(org.jurisdiction?.city ?? "");

  const [saving, setSaving] = React.useState(false);

  async function handleSave() {
    setSaving(true);
    try {
      let jurisdiction_id = org.jurisdiction?.id ?? null;

      if (jurState || jurCounty || jurCity) {
        const { data: j, error: jErr } = await supabase
          .from("rolodex_jurisdictions")
          .upsert(
            {
              id: jurisdiction_id || undefined,
              state: jurState || null,
              county: jurCounty || null,
              city: jurCity || null,
            },
            { onConflict: "id" }
          )
          .select()
          .single();
        if (jErr) throw jErr;
        jurisdiction_id = j.id;
      } else {
        jurisdiction_id = null;
      }

      const { error: oErr } = await supabase
        .from("rolodex_organizations")
        .update({
          legal_name: legalName,
          display_name: displayName || legalName,
          org_type: orgType,
          ein: ein || null,
          website: website || null,
          notes: notes || null,
          jurisdiction_id,
        })
        .eq("id", org.id);

      if (oErr) throw oErr;

      toast.success("Organization updated.");
      onSaved();
    } catch (e: any) {
      toast.error(e.message || "Failed to save organization.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="mt-4">
      <CardHeader>
        <CardTitle>Overview</CardTitle>
        <CardDescription>Edit core fields and jurisdiction.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <Label>Legal Name</Label>
            <Input value={legalName} onChange={(e) => setLegalName(e.target.value)} />
          </div>
          <div>
            <Label>Display Name</Label>
            <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
          </div>
          <div>
            <Label>Type</Label>
            <Select value={orgType} onValueChange={(v) => setOrgType(v as OrgType)}>
              <SelectTrigger>
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="employer">Employer</SelectItem>
                <SelectItem value="bank">Bank</SelectItem>
                <SelectItem value="court">Court</SelectItem>
                <SelectItem value="sheriff">Sheriff</SelectItem>
                <SelectItem value="process_server">Process Server</SelectItem>
                <SelectItem value="agency">Agency</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>EIN</Label>
            <Input value={ein} onChange={(e) => setEin(e.target.value)} placeholder="12-3456789" />
          </div>
          <div>
            <Label>Website</Label>
            <Input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://…" />
          </div>
          <div className="md:col-span-2">
            <Label>Notes</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
          </div>
        </div>

        <div className="pt-2">
          <h3 className="font-medium mb-2">Jurisdiction</h3>
          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <Label>State</Label>
              <Input value={jurState} onChange={(e) => setJurState(e.target.value)} placeholder="MI" />
            </div>
            <div>
              <Label>County</Label>
              <Input value={jurCounty} onChange={(e) => setJurCounty(e.target.value)} placeholder="Wayne" />
            </div>
            <div>
              <Label>City</Label>
              <Input value={jurCity} onChange={(e) => setJurCity(e.target.value)} placeholder="Detroit" />
            </div>
          </div>
        </div>

        <div>
          <Label>Tags</Label>
          <CardDescription className="mb-2">Label this organization to power filters and workflows.</CardDescription>
          <TagEditor
            organizationId={org.id}
            initialTags={(org as any).tag_links?.map((t: any) => t?.tag?.label).filter(Boolean) || []}
          />
        </div>

        <div className="flex justify-end">
          <Button onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
            Save Changes
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ----------------------------- Contact Methods Tab -----------------------------
function ContactMethodsTab({
  orgId,
  methods,
  onChanged,
}: {
  orgId: string;
  methods: RolodexContactMethod[];
  onChanged: () => void;
}) {
  const [openAdd, setOpenAdd] = React.useState(false);
  const [editing, setEditing] = React.useState<RolodexContactMethod | null>(null);

  const qc = useQueryClient();

  const markVerified = async (id: string) => {
    const { error } = await supabase
      .from("rolodex_contact_methods")
      .update({ last_verified_at: new Date().toISOString(), verification_source: "Manual verify" })
      .eq("id", id);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Marked as verified.");
      qc.invalidateQueries({ queryKey: ["rolodex-org", orgId] });
      onChanged();
    }
  };

  const setPrimary = async (id: string, method_type: RolodexContactMethod["method_type"]) => {
    const { error: e1 } = await supabase
      .from("rolodex_contact_methods")
      .update({ is_primary: false })
      .eq("owner_type", "organization")
      .eq("owner_id", orgId)
      .eq("method_type", method_type);
    if (e1) return toast.error(e1.message);

    const { error: e2 } = await supabase
      .from("rolodex_contact_methods")
      .update({ is_primary: true })
      .eq("id", id);
    if (e2) return toast.error(e2.message);

    toast.success("Primary updated.");
    qc.invalidateQueries({ queryKey: ["rolodex-org", orgId] });
    onChanged();
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("rolodex_contact_methods").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Contact method removed.");
    qc.invalidateQueries({ queryKey: ["rolodex-org", orgId] });
    onChanged();
  };

  return (
    <Card className="mt-4">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Contact Methods</CardTitle>
          <CardDescription>Addresses, phones, emails, faxes, and portals.</CardDescription>
        </div>
        <Dialog open={openAdd} onOpenChange={setOpenAdd}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Method
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle>Add Contact Method</DialogTitle>
              <DialogDescription>Specify the type and details.</DialogDescription>
            </DialogHeader>
            <ContactMethodForm
              orgId={orgId}
              onSaved={() => {
                setOpenAdd(false);
                onChanged();
              }}
            />
          </DialogContent>
        </Dialog>
      </CardHeader>

      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>Value / Address</TableHead>
                <TableHead>Verified</TableHead>
                <TableHead>Primary</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {methods.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    No contact methods yet.
                  </TableCell>
                </TableRow>
              ) : (
                methods.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="capitalize">{m.method_type}</TableCell>
                    <TableCell className="text-sm">
                      {m.method_type === "address" ? (
                        <div>
                          <div>{m.address_line1} {m.address_line2}</div>
                          <div>{[m.city, m.state, m.postal].filter(Boolean).join(", ")}</div>
                        </div>
                      ) : (
                        <div>{m.value || "—"}</div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{lastVerifiedLabel(m)}</Badge>
                    </TableCell>
                    <TableCell>{m.is_primary ? <Badge>Primary</Badge> : "—"}</TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button variant="outline" size="sm" onClick={() => markVerified(m.id)}>
                        Verify
                      </Button>
                      {!m.is_primary && (
                        <Button variant="outline" size="sm" onClick={() => setPrimary(m.id, m.method_type)}>
                          Set Primary
                        </Button>
                      )}
                      <Dialog open={!!editing && editing.id === m.id} onOpenChange={(v) => !v && setEditing(null)}>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm" onClick={() => setEditing(m)}>
                            <Edit className="h-4 w-4 mr-1" />
                            Edit
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-xl">
                          <DialogHeader>
                            <DialogTitle>Edit Contact Method</DialogTitle>
                            <DialogDescription>Update this method.</DialogDescription>
                          </DialogHeader>
                          <ContactMethodForm
                            orgId={orgId}
                            method={editing ?? undefined}
                            onSaved={() => {
                              setEditing(null);
                              onChanged();
                            }}
                          />
                        </DialogContent>
                      </Dialog>
                      <Button variant="destructive" size="sm" onClick={() => remove(m.id)}>
                        <Trash className="h-4 w-4 mr-1" />
                        Remove
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

function ContactMethodForm({
  orgId,
  method,
  onSaved,
}: {
  orgId: string;
  method?: RolodexContactMethod;
  onSaved: () => void;
}) {
  const [methodType, setMethodType] = React.useState<RolodexContactMethod["method_type"]>(
    method?.method_type ?? "address"
  );
  const [value, setValue] = React.useState(method?.value ?? "");
  const [primary, setPrimary] = React.useState<boolean>(method?.is_primary ?? false);
  const [address, setAddress] = React.useState({
    line1: method?.address_line1 ?? "",
    line2: method?.address_line2 ?? "",
    city: method?.city ?? "",
    state: method?.state ?? "",
    postal: method?.postal ?? "",
  });
  const [saving, setSaving] = React.useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      if (method) {
        const { error } = await supabase
          .from("rolodex_contact_methods")
          .update({
            method_type: methodType,
            value: methodType !== "address" ? value || null : null,
            is_primary: primary,
            address_line1: methodType === "address" ? address.line1 : null,
            address_line2: methodType === "address" ? address.line2 : null,
            city: methodType === "address" ? address.city : null,
            state: methodType === "address" ? address.state : null,
            postal: methodType === "address" ? address.postal : null,
          })
          .eq("id", method.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("rolodex_contact_methods").insert({
          owner_type: "organization",
          owner_id: orgId,
          method_type: methodType,
          value: methodType !== "address" ? value || null : null,
          is_primary: primary,
          address_line1: methodType === "address" ? address.line1 : null,
          address_line2: methodType === "address" ? address.line2 : null,
          city: methodType === "address" ? address.city : null,
          state: methodType === "address" ? address.state : null,
          postal: methodType === "address" ? address.postal : null,
          last_verified_at: new Date().toISOString(),
          verification_source: "Manual entry",
        });
        if (error) throw error;
      }

      toast.success("Saved.");
      onSaved();
    } catch (e: any) {
      toast.error(e.message || "Save failed.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <Label>Type</Label>
        <Select
          value={methodType}
          onValueChange={(v) => setMethodType(v as RolodexContactMethod["method_type"])}
        >
          <SelectTrigger>
            <SelectValue placeholder="Choose type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="address">Address</SelectItem>
            <SelectItem value="phone">Phone</SelectItem>
            <SelectItem value="email">Email</SelectItem>
            <SelectItem value="fax">Fax</SelectItem>
            <SelectItem value="portal">Portal</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {methodType === "address" ? (
        <div className="grid md:grid-cols-2 gap-3">
          <div className="md:col-span-2">
            <Label>Address Line 1</Label>
            <Input value={address.line1} onChange={(e) => setAddress({ ...address, line1: e.target.value })} />
          </div>
          <div className="md:col-span-2">
            <Label>Address Line 2</Label>
            <Input value={address.line2} onChange={(e) => setAddress({ ...address, line2: e.target.value })} />
          </div>
          <div>
            <Label>City</Label>
            <Input value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} />
          </div>
          <div>
            <Label>State</Label>
            <Input value={address.state} onChange={(e) => setAddress({ ...address, state: e.target.value })} />
          </div>
          <div>
            <Label>Postal</Label>
            <Input value={address.postal} onChange={(e) => setAddress({ ...address, postal: e.target.value })} />
          </div>
        </div>
      ) : (
        <div>
          <Label>Value</Label>
          <Input value={value} onChange={(e) => setValue(e.target.value)} placeholder={methodType === "portal" ? "https://…" : ""} />
        </div>
      )}

      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">Make primary</div>
        <Button variant={primary ? "default" : "outline"} size="sm" onClick={() => setPrimary((p) => !p)}>
          {primary ? "Primary" : "Set Primary"}
        </Button>
      </div>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
          Save
        </Button>
      </div>
    </div>
  );
}

// ----------------------------- People Tab -----------------------------
function PeopleTab({
  orgId,
  rows,
  onChanged,
}: {
  orgId: string;
  rows: RolodexContact[];
  onChanged: () => void;
}) {
  const [open, setOpen] = React.useState(false);
  const [fullName, setFullName] = React.useState("");
  const [title, setTitle] = React.useState("");

  const add = async () => {
    if (!fullName) return toast.error("Full name required.");
    const { error } = await supabase.from("rolodex_contacts").insert({
      organization_id: orgId,
      full_name: fullName,
      title: title || null,
      preferred_channel: "none",
      dnc: false,
    });
    if (error) return toast.error(error.message);
    toast.success("Contact added.");
    setOpen(false);
    setFullName("");
    setTitle("");
    onChanged();
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("rolodex_contacts").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Contact removed.");
    onChanged();
  };

  return (
    <Card className="mt-4">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>People</CardTitle>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Person
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Contact</DialogTitle>
              <DialogDescription>Attach a named person to this organization.</DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>Full Name</Label>
                <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </div>
              <div>
                <Label>Title</Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div className="flex justify-end">
                <Button onClick={add}>Save</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Title</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="text-center py-8 text-muted-foreground">
                  No people yet.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>{p.full_name}</TableCell>
                  <TableCell>{p.title || "—"}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="destructive" size="sm" onClick={() => remove(p.id)}>
                      <Trash className="h-4 w-4 mr-1" />
                      Remove
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

// ----------------------------- Departments Tab -----------------------------
function DepartmentsTab({
  orgId,
  rows,
  onChanged,
}: {
  orgId: string;
  rows: RolodexDepartment[];
  onChanged: () => void;
}) {
  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState("");

  const add = async () => {
    if (!name) return toast.error("Name required.");
    const { error } = await supabase.from("rolodex_departments").insert({
      organization_id: orgId,
      name,
    });
    if (error) return toast.error(error.message);
    toast.success("Department added.");
    setOpen(false);
    setName("");
    onChanged();
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("rolodex_departments").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Department removed.");
    onChanged();
  };

  return (
    <Card className="mt-4">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Departments</CardTitle>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Department
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Department</DialogTitle>
              <DialogDescription>Create a department under this organization.</DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>Name</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="flex justify-end">
                <Button onClick={add}>Save</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={2} className="text-center py-8 text-muted-foreground">
                  No departments yet.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((d) => (
                <TableRow key={d.id}>
                  <TableCell>{d.name}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="destructive" size="sm" onClick={() => remove(d.id)}>
                      <Trash className="h-4 w-4 mr-1" />
                      Remove
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

// ----------------------------- Cases Linked Tab -----------------------------
function CasesLinkedTab({
  rows,
}: {
  rows: Array<{ id: string; role: string; related_id: string; cases: { id: string; case_number: string; debtor_name: string | null; judgment_date: string | null } | null }>;
}) {
  return (
    <Card className="mt-4">
      <CardHeader>
        <CardTitle>Cases Linked</CardTitle>
        <CardDescription>Cases that reference this organization.</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Role</TableHead>
              <TableHead>Case Number</TableHead>
              <TableHead>Debtor Name</TableHead>
              <TableHead>Judgment Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                  No cases linked yet.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="capitalize">{r.role.replace(/_/g, " ")}</TableCell>
                  <TableCell>{r.cases?.case_number ?? "—"}</TableCell>
                  <TableCell>{r.cases?.debtor_name ?? "—"}</TableCell>
                  <TableCell>{r.cases?.judgment_date ? new Date(r.cases.judgment_date).toLocaleDateString() : "—"}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
