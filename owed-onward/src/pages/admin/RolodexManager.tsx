import * as React from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useOrganizationRole } from "@/hooks/useOrganizationRole";

import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { RolodexQuickAddDialog } from "@/components/rolodex/RolodexQuickAddDialog";
import { TagMultiSelect } from "@/components/rolodex/TagMultiSelect";
import { BulkTagApplyBar } from "@/components/rolodex/BulkTagApplyBar";
import { BulkMarkVerifiedBar } from "@/components/rolodex/BulkMarkVerifiedBar";
import { ReverificationSweepBar } from "@/components/rolodex/ReverificationSweepBar";
import { BulkRemoveTagsBar } from "@/components/rolodex/BulkRemoveTagsBar";
import { RunSweepNowButton } from "@/components/rolodex/RunSweepNowButton";
import { RecentSweepHistory } from "@/components/rolodex/RecentSweepHistory";

import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";

import { Building2, Search, Plus, Loader2 } from "lucide-react";
import { toast } from "sonner";

import type { RolodexOrganization, OrgType } from "@/types/rolodex_types_uuid";

// Smart Lists presets
const SMART_LISTS: Record<
  string,
  { label: string; tags: string[]; type?: OrgType | "all" }
> = {
  custom: { label: "Custom Filters", tags: [] },
  efileCourts: { label: "Courts — eFile Enabled", tags: ["eFile enabled"], type: "court" },
  portalEmployers: { label: "Employers — Payroll Portal", tags: ["portal available"], type: "employer" },
  coverSheetBanks: { label: "Banks — Requires Cover Sheet", tags: ["requires cover sheet"], type: "bank" },
  staleVerify: { label: "Any — Needs Re-verification", tags: ["needs re-verification"] },
};

function qualityVariant(score: number) {
  if (score >= 71) return "success";
  if (score >= 41) return "warning";
  return "destructive";
}

async function fetchOrganizations(
  search: string,
  type: OrgType | "all",
  state: string,
  county: string,
  tags: string[]
) {
  // Step 1: Get jurisdiction IDs if filtering by state/county
  let jurisdictionIds: string[] | null = null;
  if (state || county) {
    let jurQuery = supabase.from("rolodex_jurisdictions").select("id");
    if (state) jurQuery = jurQuery.eq("state", state);
    if (county) jurQuery = jurQuery.eq("county", county);
    const { data: jurIds } = await jurQuery;
    if (!jurIds || jurIds.length === 0) return [];
    jurisdictionIds = jurIds.map((j) => j.id);
  }

  // Step 2: Get organizations (NO JOINS - all tables use polymorphic relationships)
  let query = supabase
    .from("rolodex_organizations")
    .select("*")
    .order("data_quality_score", { ascending: false })
    .limit(100);

  if (search) {
    query = query.or(`legal_name.ilike.%${search}%,display_name.ilike.%${search}%`);
  }
  if (type && type !== "all") {
    query = query.eq("org_type", type);
  }
  if (jurisdictionIds) {
    query = query.in("jurisdiction_id", jurisdictionIds);
  }

  const { data: orgsData, error } = await query;
  if (error) {
    console.error("Rolodex fetch error:", error);
    throw error;
  }
  
  let rows = orgsData || [];
  if (rows.length === 0) return [];

  const orgIds = rows.map((o: any) => o.id);
  const jurisdictionIdsToFetch = rows.map((o: any) => o.jurisdiction_id).filter(Boolean);

  // Step 3: Fetch jurisdictions separately
  const { data: jurisdictions } = jurisdictionIdsToFetch.length > 0
    ? await supabase
        .from("rolodex_jurisdictions")
        .select("id, state, county, city")
        .in("id", jurisdictionIdsToFetch)
    : { data: [] };

  const jurisdictionMap: Record<string, any> = {};
  (jurisdictions || []).forEach((j: any) => {
    jurisdictionMap[j.id] = j;
  });

  // Step 4: Fetch contact methods separately (polymorphic)
  const { data: contactMethods } = await supabase
    .from("rolodex_contact_methods")
    .select("id, owner_id, method_type, is_primary, value, address_line1, city, state, postal")
    .eq("owner_type", "organization")
    .in("owner_id", orgIds);

  const methodsByOrg: Record<string, any[]> = {};
  (contactMethods || []).forEach((cm: any) => {
    if (!methodsByOrg[cm.owner_id]) methodsByOrg[cm.owner_id] = [];
    methodsByOrg[cm.owner_id].push(cm);
  });

  // Step 5: Fetch tag_links separately (polymorphic)
  const { data: tagLinks } = await supabase
    .from("rolodex_tag_links")
    .select("owner_id, tag_id")
    .eq("owner_type", "organization")
    .in("owner_id", orgIds);

  // Get unique tag IDs and fetch tag labels
  const tagIdsSet = new Set((tagLinks || []).map((tl: any) => tl.tag_id));
  const tagIds = Array.from(tagIdsSet);
  
  let tagLabels: Record<string, string> = {};
  if (tagIds.length > 0) {
    const { data: tagsData } = await supabase
      .from("rolodex_tags")
      .select("id, label")
      .in("id", tagIds);
    (tagsData || []).forEach((t: any) => {
      tagLabels[t.id] = t.label;
    });
  }

  const tagsByOrg: Record<string, string[]> = {};
  (tagLinks || []).forEach((tl: any) => {
    if (!tagsByOrg[tl.owner_id]) tagsByOrg[tl.owner_id] = [];
    const label = tagLabels[tl.tag_id];
    if (label) tagsByOrg[tl.owner_id].push(label);
  });

  // Step 6: Combine everything
  rows = rows.map((o: any) => ({
    ...o,
    jurisdiction: jurisdictionMap[o.jurisdiction_id] || null,
    contact_methods: methodsByOrg[o.id] || [],
    tag_links: (tagsByOrg[o.id] || []).map((label: string) => ({ tag: { label } }))
  }));

  // Step 7: Client-side filter for tags
  if (tags.length) {
    rows = rows.filter((o: any) => {
      const labels = new Set(
        (o.tag_links || []).map((t: any) => t?.tag?.label).filter(Boolean)
      );
      return tags.every((tg) => labels.has(tg));
    });
  }

  return rows;
}

export default function RolodexManager() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { role } = useOrganizationRole();

  const [search, setSearch] = React.useState("");
  const [typeFilter, setTypeFilter] = React.useState<OrgType | "all">("all");
  const [stateFilter, setStateFilter] = React.useState("");
  const [countyFilter, setCountyFilter] = React.useState("");
  const [selectedTags, setSelectedTags] = React.useState<string[]>([]);
  const [smartList, setSmartList] = React.useState<string>("custom");

  const { data: orgs, isLoading } = useQuery({
    queryKey: ["rolodex", search, typeFilter, stateFilter, countyFilter, selectedTags],
    queryFn: () => fetchOrganizations(search, typeFilter, stateFilter, countyFilter, selectedTags),
  });
  
  const applySmartList = (key: string) => {
    setSmartList(key);
    const preset = SMART_LISTS[key];
    setSelectedTags(preset.tags);
    if (preset.type) setTypeFilter(preset.type);
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold">Organization Rolodex</h1>
            {smartList !== "custom" && (
              <Badge variant="secondary">
                {SMART_LISTS[smartList].label}
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            Manage employers, courts, banks, sheriffs, and other third parties.
          </p>
        </div>
        <RolodexQuickAddDialog
          onCreated={(org) => {
            toast.success("Organization created.");
            qc.invalidateQueries({ queryKey: ["rolodex"] });
            navigate(`/admin/rolodex/${org.id}`);
          }}
          trigger={
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Organization
            </Button>
          }
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Search & Filter</CardTitle>
          <CardDescription>Find organizations by name, type, jurisdiction, or tags.</CardDescription>
        </CardHeader>
        <CardContent>
          {/* Smart Lists */}
          <div className="mb-6">
            <Label className="mb-2 block">Smart Lists</Label>
            <div className="flex flex-wrap gap-2">
              {Object.entries(SMART_LISTS).map(([key, preset]) => (
                <Button
                  key={key}
                  type="button"
                  variant={smartList === key ? "default" : "outline"}
                  size="sm"
                  onClick={() => applySmartList(key)}
                  className="rounded-full"
                >
                  {preset.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-4 gap-4">
            <div>
              <Label>Search Name</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  className="pl-9"
                  placeholder="Type to search…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
            <div>
              <Label>Type</Label>
              <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as OrgType | "all")}>
                <SelectTrigger>
                  <SelectValue placeholder="All types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="employer">Employer</SelectItem>
                  <SelectItem value="bank">Bank</SelectItem>
                  <SelectItem value="court">Court</SelectItem>
                  <SelectItem value="clerk">Clerk of Courts</SelectItem>
                  <SelectItem value="sheriff">Sheriff</SelectItem>
                  <SelectItem value="process_server">Process Server</SelectItem>
                  <SelectItem value="agency">Agency</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>State</Label>
              <Input placeholder="MI" value={stateFilter} onChange={(e) => setStateFilter(e.target.value.toUpperCase())} />
            </div>
            <div>
              <Label>County</Label>
              <Input placeholder="Wayne" value={countyFilter} onChange={(e) => setCountyFilter(e.target.value)} />
            </div>
            
            {/* Tags Multi-Select */}
            <div className="md:col-span-4">
              <TagMultiSelect
                value={selectedTags}
                onChange={(labels) => {
                  setSmartList("custom");
                  setSelectedTags(labels);
                }}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bulk Actions */}
      {orgs && orgs.length > 0 && (
        <>
          <Card className="mt-4">
            <CardHeader>
              <CardTitle>Tag Management</CardTitle>
              <CardDescription>Apply or remove tags from all organizations matching current filters.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <BulkTagApplyBar
                organizationIds={orgs.map((o) => o.id)}
                onDone={() => qc.invalidateQueries({ queryKey: ["rolodex"] })}
              />
              <BulkRemoveTagsBar
                organizationIds={orgs.map((o) => o.id)}
                onDone={() => qc.invalidateQueries({ queryKey: ["rolodex"] })}
              />
            </CardContent>
          </Card>

          <Card className="mt-4">
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
              <div className="space-y-1">
                <CardTitle>Verification & Data Hygiene</CardTitle>
                <CardDescription>Batch verify contact methods and maintain data quality tags.</CardDescription>
              </div>
              <RunSweepNowButton />
            </CardHeader>
            <CardContent className="space-y-3">
              <BulkMarkVerifiedBar
                organizationIds={orgs.map((o) => o.id)}
                onDone={() => qc.invalidateQueries({ queryKey: ["rolodex"] })}
              />
              <ReverificationSweepBar
                organizationIds={orgs.map((o) => o.id)}
                onDone={() => qc.invalidateQueries({ queryKey: ["rolodex"] })}
              />
            </CardContent>
          </Card>
        </>
      )}

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Organizations</CardTitle>
          <CardDescription>
            {isLoading ? "Loading…" : `${orgs?.length || 0} results`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin mr-2" />
              Loading organizations…
            </div>
          ) : !orgs || orgs.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Building2 className="h-12 w-12 mx-auto mb-4 opacity-20" />
              <p>No organizations found.</p>
              <p className="text-sm">Try adjusting your filters or create a new one.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Phone / Fax</TableHead>
                    <TableHead>Address</TableHead>
                    <TableHead>Quality</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orgs.map((org) => {
                    const methods = (org as any).contact_methods || [];
                    const phone = methods.find((m: any) => m.method_type === 'phone')?.value;
                    const fax = methods.find((m: any) => m.method_type === 'fax')?.value;
                    const address = methods.find((m: any) => m.method_type === 'address');
                    const tags = ((org as any).tag_links ?? [])
                      .map((t: any) => t?.tag?.label)
                      .filter(Boolean) as string[];
                    
                    return (
                      <TableRow key={org.id}>
                        <TableCell className="font-medium">
                          {org.display_name || org.legal_name}
                          {tags.length > 0 && (
                            <div className="mt-1 flex flex-wrap gap-1">
                              {tags.slice(0, 3).map((tag: string) => (
                                <Badge key={tag} variant="outline" className="text-[10px]">
                                  {tag}
                                </Badge>
                              ))}
                              {tags.length > 3 && (
                                <Badge variant="secondary" className="text-[10px]">
                                  +{tags.length - 3}
                                </Badge>
                              )}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="capitalize">{(org.org_type || "").replace("_", " ")}</TableCell>
                        <TableCell className="text-sm">
                          {(org as any).jurisdiction
                            ? [(org as any)?.jurisdiction?.county || "", (org as any)?.jurisdiction?.state || ""]
                                .filter(Boolean)
                                .join(", ")
                            : "—"}
                        </TableCell>
                        <TableCell className="text-sm">
                          {phone && <div className="font-mono">{phone}</div>}
                          {fax && <div className="font-mono text-muted-foreground text-xs">Fax: {fax}</div>}
                          {!phone && !fax && <span className="text-muted-foreground">—</span>}
                        </TableCell>
                        <TableCell className="text-sm max-w-[200px]">
                          {address ? (
                            <div className="text-xs">
                              {address.address_line1 && <div>{address.address_line1}</div>}
                              {(address.city || address?.state || "" || address?.postal || "") && (
                                <div>{[address.city, address?.state || "", address?.postal || ""].filter(Boolean).join(", ")}</div>
                              )}
                            </div>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant={qualityVariant(org.data_quality_score) as any}>
                            {org.data_quality_score}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigate(`/admin/rolodex/${org.id}`)}
                          >
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <RecentSweepHistory />
    </DashboardLayout>
  );
}
