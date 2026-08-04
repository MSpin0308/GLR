import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DollarSign, Download, Search, Filter, Calendar, TrendingUp, TrendingDown, AlertCircle, CheckCircle2, CreditCard, ExternalLink } from "lucide-react";
import { format } from "date-fns";
import { Link } from "react-router-dom";

interface CostEntry {
  id: string;
  case_id: string;
  case_number?: string;
  debtor_name?: string;
  vendor: string;
  cost_type: string;
  description: string;
  amount: number;
  cost_recovery_type: string | null;
  catalog_name?: string;
  catalog_category?: string;
  incurred_at: string;
  county?: string;
  source: "case_costs" | "research_log";
}

export default function CostsLedger() {
  const [searchTerm, setSearchTerm] = useState("");
  const [dateRange, setDateRange] = useState({ from: "", to: "" });
  const [filterType, setFilterType] = useState<string>("all");
  const [filterCategory, setFilterCategory] = useState<string>("all");

  // Fetch all case costs with case and catalog info
  const { data: caseCosts, isLoading: loadingCaseCosts } = useQuery({
    queryKey: ["all-case-costs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("case_costs")
        .select(`
          id, case_id, vendor, cost_type, description, amount, 
          cost_recovery_type, county, incurred_at, billable_category,
          cases!inner(case_number, debtor_name),
          cost_catalog:cost_catalog_id(name, category)
        `)
        .order("incurred_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return data?.map((c) => ({
        id: c.id,
        case_id: c.case_id,
        case_number: (c.cases as any)?.case_number,
        debtor_name: (c.cases as any)?.debtor_name,
        vendor: c.vendor,
        cost_type: c.cost_type,
        description: c.description,
        amount: c.amount,
        cost_recovery_type: c.cost_recovery_type,
        catalog_name: (c.cost_catalog as any)?.name,
        catalog_category: (c.cost_catalog as any)?.category || c.billable_category,
        incurred_at: c.incurred_at,
        county: c.county,
        source: "case_costs" as const,
      })) || [];
    },
  });

  // Fetch all research costs
  const { data: researchCosts, isLoading: loadingResearchCosts } = useQuery({
    queryKey: ["all-research-costs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("debtor_research_log")
        .select(`
          id, case_id, research_type, cost_dollars, billed_amount, billable_to,
          results_summary, performed_at,
          cases!inner(case_number, debtor_name),
          cost_catalog:cost_catalog_id(name, category)
        `)
        .order("performed_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return data?.map((r) => ({
        id: r.id,
        case_id: r.case_id,
        case_number: (r.cases as any)?.case_number,
        debtor_name: (r.cases as any)?.debtor_name,
        vendor: r.research_type?.replace(/_/g, " ") || "Research",
        cost_type: "research",
        description: r.results_summary || `${r.research_type} search`,
        amount: r.cost_dollars || 0,
        cost_recovery_type: r.billable_to === "non_billable" ? "internal" : r.billable_to === "debtor" ? "recoverable" : "client_billable",
        catalog_name: (r.cost_catalog as any)?.name,
        catalog_category: (r.cost_catalog as any)?.category || "research",
        incurred_at: r.performed_at,
        county: null,
        source: "research_log" as const,
      })) || [];
    },
  });

  // Combine and sort all costs
  const allCosts: CostEntry[] = [
    ...(caseCosts || []),
    ...(researchCosts || []),
  ].sort((a, b) => new Date(b.incurred_at).getTime() - new Date(a.incurred_at).getTime());

  // Apply filters
  const filteredCosts = allCosts.filter((cost) => {
    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      if (
        !cost.case_number?.toLowerCase().includes(term) &&
        !cost.debtor_name?.toLowerCase().includes(term) &&
        !cost.vendor.toLowerCase().includes(term) &&
        !cost.description.toLowerCase().includes(term)
      ) {
        return false;
      }
    }

    // Date range filter
    if (dateRange.from && new Date(cost.incurred_at) < new Date(dateRange.from)) return false;
    if (dateRange.to && new Date(cost.incurred_at) > new Date(dateRange.to)) return false;

    // Type filter
    if (filterType !== "all") {
      if (filterType === "internal" && !["internal", "internal_only", "non_billable"].includes(cost.cost_recovery_type || "")) return false;
      if (filterType === "recoverable" && !["recoverable", "debtor_recoverable", "debtor"].includes(cost.cost_recovery_type || "")) return false;
      if (filterType === "client_billable" && !["client_billable", "client"].includes(cost.cost_recovery_type || "")) return false;
    }

    // Category filter
    if (filterCategory !== "all" && cost.catalog_category !== filterCategory) return false;

    return true;
  });

  // Calculate totals
  const totals = {
    internal: filteredCosts
      .filter((c) => ["internal", "internal_only", "non_billable"].includes(c.cost_recovery_type || ""))
      .reduce((sum, c) => sum + c.amount, 0),
    recoverable: filteredCosts
      .filter((c) => ["recoverable", "debtor_recoverable", "debtor"].includes(c.cost_recovery_type || ""))
      .reduce((sum, c) => sum + c.amount, 0),
    clientBillable: filteredCosts
      .filter((c) => ["client_billable", "client"].includes(c.cost_recovery_type || ""))
      .reduce((sum, c) => sum + c.amount, 0),
    total: filteredCosts.reduce((sum, c) => sum + c.amount, 0),
  };

  // Get unique categories for filter
  const categories = [...new Set(allCosts.map((c) => c.catalog_category).filter(Boolean))];

  const getCostTypeBadge = (type: string | null) => {
    switch (type) {
      case "internal":
      case "internal_only":
      case "non_billable":
        return <Badge variant="secondary" className="text-xs">INTERNAL</Badge>;
      case "recoverable":
      case "debtor_recoverable":
      case "debtor":
        return <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 text-xs">RECOVERABLE</Badge>;
      case "client_billable":
      case "client":
        return <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 text-xs">CLIENT</Badge>;
      default:
        return <Badge variant="outline" className="text-xs">{type || "Unknown"}</Badge>;
    }
  };

  const exportToCSV = () => {
    const headers = ["Date", "Case #", "Debtor", "Vendor", "Description", "Amount", "Type", "Category", "County"];
    const rows = filteredCosts.map((c) => [
      format(new Date(c.incurred_at), "yyyy-MM-dd"),
      c.case_number || "",
      c.debtor_name || "",
      c.vendor,
      c.description.replace(/,/g, ";"),
      c.amount.toFixed(2),
      c.cost_recovery_type || "",
      c.catalog_category || "",
      c.county || "",
    ]);

    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `costs-ledger-${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();
  };

  const isLoading = loadingCaseCosts || loadingResearchCosts;

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <DollarSign className="h-8 w-8" />
              Global Costs Ledger
            </h1>
            <p className="text-muted-foreground mt-1">
              View all costs across all cases in one place
            </p>
          </div>
          <Button onClick={exportToCSV} variant="outline" className="gap-2">
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <AlertCircle className="h-4 w-4" />
                Internal Costs
              </div>
              <p className="text-2xl font-bold text-gray-700 dark:text-gray-300 mt-1">
                ${totals.internal.toFixed(2)}
              </p>
              <p className="text-xs text-muted-foreground">Deducted from share</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 text-sm text-green-700 dark:text-green-400">
                <CheckCircle2 className="h-4 w-4" />
                Recoverable
              </div>
              <p className="text-2xl font-bold text-green-700 dark:text-green-300 mt-1">
                ${totals.recoverable.toFixed(2)}
              </p>
              <p className="text-xs text-green-600">Added to judgment</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 text-sm text-blue-700 dark:text-blue-400">
                <CreditCard className="h-4 w-4" />
                Client-Billable
              </div>
              <p className="text-2xl font-bold text-blue-700 dark:text-blue-300 mt-1">
                ${totals.clientBillable.toFixed(2)}
              </p>
              <p className="text-xs text-blue-600">Charged to client</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <TrendingUp className="h-4 w-4" />
                Total Costs
              </div>
              <p className="text-2xl font-bold mt-1">
                ${totals.total.toFixed(2)}
              </p>
              <p className="text-xs text-muted-foreground">{filteredCosts.length} entries</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-4">
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div className="relative md:col-span-2">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by case, debtor, vendor..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>

              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger>
                  <SelectValue placeholder="Cost Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="internal">Internal Only</SelectItem>
                  <SelectItem value="recoverable">Recoverable</SelectItem>
                  <SelectItem value="client_billable">Client-Billable</SelectItem>
                </SelectContent>
              </Select>

              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat} value={cat!}>
                      {cat?.replace(/_/g, " ")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="flex gap-2">
                <Input
                  type="date"
                  placeholder="From"
                  value={dateRange.from}
                  onChange={(e) => setDateRange((prev) => ({ ...prev, from: e.target.value }))}
                />
                <Input
                  type="date"
                  placeholder="To"
                  value={dateRange.to}
                  onChange={(e) => setDateRange((prev) => ({ ...prev, to: e.target.value }))}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Costs Table */}
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Case</TableHead>
                  <TableHead>Vendor</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Category</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      Loading costs...
                    </TableCell>
                  </TableRow>
                ) : filteredCosts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No costs found matching filters
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredCosts.slice(0, 100).map((cost) => (
                    <TableRow key={`${cost.source}-${cost.id}`}>
                      <TableCell className="whitespace-nowrap">
                        {format(new Date(cost.incurred_at), "MMM d, yyyy")}
                      </TableCell>
                      <TableCell>
                        <Link
                          to={`/admin/cases/${cost.case_id}`}
                          className="text-primary hover:underline flex items-center gap-1"
                        >
                          {cost.case_number || "Unknown"}
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                        <p className="text-xs text-muted-foreground truncate max-w-[150px]">
                          {cost.debtor_name}
                        </p>
                      </TableCell>
                      <TableCell>{cost.vendor}</TableCell>
                      <TableCell className="max-w-[250px] truncate" title={cost.description}>
                        {cost.description}
                      </TableCell>
                      <TableCell className="font-medium">${cost.amount.toFixed(2)}</TableCell>
                      <TableCell>{getCostTypeBadge(cost.cost_recovery_type)}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {cost.catalog_category?.replace(/_/g, " ") || "—"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
            {filteredCosts.length > 100 && (
              <div className="p-4 text-center text-sm text-muted-foreground border-t">
                Showing 100 of {filteredCosts.length} results. Export to CSV for full data.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
