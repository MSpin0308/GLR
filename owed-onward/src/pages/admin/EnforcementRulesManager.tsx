import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Search, Edit, Trash2, ExternalLink, BookOpen, FileText, Scale, Building2, Upload } from "lucide-react";

interface StateRule {
  id: string;
  state_code: string;
  rule_category: string;
  statute_reference: string | null;
  rule_name: string;
  rule_content: string;
  rule_summary: string | null;
  source_url: string | null;
  is_current: boolean;
  created_at: string;
}

const STATES = [
  { code: "MN", name: "Minnesota" },
  { code: "MI", name: "Michigan" },
  { code: "IL", name: "Illinois" },
  { code: "WI", name: "Wisconsin" },
  { code: "IN", name: "Indiana" },
];

const RULE_CATEGORIES = [
  { value: "garnishment", label: "Garnishment" },
  { value: "execution", label: "Execution / Levy" },
  { value: "liens", label: "Liens" },
  { value: "discovery", label: "Discovery" },
  { value: "contempt", label: "Contempt" },
  { value: "exemptions", label: "Exemptions" },
  { value: "foreign_judgment", label: "Foreign Judgment" },
  { value: "general", label: "General" },
];

export default function EnforcementRulesManager() {
  const [selectedState, setSelectedState] = useState("MN");
  const [rules, setRules] = useState<StateRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showBulkImportDialog, setShowBulkImportDialog] = useState(false);
  const [bulkImportText, setBulkImportText] = useState("");
  const [bulkImportCategory, setBulkImportCategory] = useState("general");
  const [bulkImporting, setBulkImporting] = useState(false);
  const [editingRule, setEditingRule] = useState<StateRule | null>(null);
  
  // Form state
  const [formData, setFormData] = useState({
    rule_category: "",
    statute_reference: "",
    rule_name: "",
    rule_content: "",
    rule_summary: "",
    source_url: "",
  });

  useEffect(() => {
    fetchRules();
  }, [selectedState]);

  const fetchRules = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("state_enforcement_rules")
        .select("*")
        .eq("state_code", selectedState)
        .eq("is_current", true)
        .order("rule_category")
        .order("rule_name");

      if (error) throw error;
      setRules(data || []);
    } catch (error: any) {
      console.error("Error fetching rules:", error);
      toast.error("Failed to load rules");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveRule = async () => {
    if (!formData.rule_name || !formData.rule_content || !formData.rule_category) {
      toast.error("Please fill in all required fields");
      return;
    }

    try {
      const ruleData = {
        state_code: selectedState,
        rule_category: formData.rule_category,
        statute_reference: formData.statute_reference || null,
        rule_name: formData.rule_name,
        rule_content: formData.rule_content,
        rule_summary: formData.rule_summary || null,
        source_url: formData.source_url || null,
        is_current: true,
      };

      if (editingRule) {
        const { error } = await supabase
          .from("state_enforcement_rules")
          .update(ruleData)
          .eq("id", editingRule.id);
        if (error) throw error;
        toast.success("Rule updated successfully");
      } else {
        const { error } = await supabase
          .from("state_enforcement_rules")
          .insert(ruleData);
        if (error) throw error;
        toast.success("Rule added successfully");
      }

      setShowAddDialog(false);
      setEditingRule(null);
      resetForm();
      fetchRules();
    } catch (error: any) {
      console.error("Error saving rule:", error);
      toast.error(error.message || "Failed to save rule");
    }
  };

  const handleDeleteRule = async (id: string) => {
    if (!confirm("Are you sure you want to delete this rule?")) return;
    
    try {
      const { error } = await supabase
        .from("state_enforcement_rules")
        .delete()
        .eq("id", id);
      if (error) throw error;
      toast.success("Rule deleted");
      fetchRules();
    } catch (error: any) {
      toast.error("Failed to delete rule");
    }
  };

  const resetForm = () => {
    setFormData({
      rule_category: "",
      statute_reference: "",
      rule_name: "",
      rule_content: "",
      rule_summary: "",
      source_url: "",
    });
  };

  const openEditDialog = (rule: StateRule) => {
    setEditingRule(rule);
    setFormData({
      rule_category: rule.rule_category,
      statute_reference: rule.statute_reference || "",
      rule_name: rule.rule_name,
      rule_content: rule.rule_content,
      rule_summary: rule.rule_summary || "",
      source_url: rule.source_url || "",
    });
    setShowAddDialog(true);
  };

  const handleBulkImport = async () => {
    if (!bulkImportText.trim()) {
      toast.error("Please paste some text to import");
      return;
    }

    setBulkImporting(true);
    try {
      // Parse the bulk text - split by double newlines or statute patterns
      const sections = bulkImportText
        .split(/\n\n+/)
        .filter(section => section.trim().length > 50);

      if (sections.length === 0) {
        toast.error("Could not parse any rules from the text. Try separating rules with blank lines.");
        return;
      }

      const rulesToInsert = sections.map((section, index) => {
        // Try to extract a statute reference (e.g., "Minn. Stat. 571.71" or "§ 550.01")
        const statuteMatch = section.match(/(?:Minn\.?\s*Stat\.?|§)\s*[\d.]+/i);
        const statute = statuteMatch ? statuteMatch[0] : null;
        
        // Use first line or first 80 chars as rule name
        const firstLine = section.split('\n')[0].trim();
        const ruleName = firstLine.length > 80 
          ? firstLine.slice(0, 80) + "..." 
          : firstLine || `Imported Rule ${index + 1}`;

        return {
          state_code: selectedState,
          rule_category: bulkImportCategory,
          statute_reference: statute,
          rule_name: ruleName,
          rule_content: section.trim(),
          rule_summary: null,
          source_url: null,
          is_current: true,
        };
      });

      const { error } = await supabase
        .from("state_enforcement_rules")
        .insert(rulesToInsert);

      if (error) throw error;

      toast.success(`Successfully imported ${rulesToInsert.length} rules`);
      setShowBulkImportDialog(false);
      setBulkImportText("");
      fetchRules();
    } catch (error: any) {
      console.error("Bulk import error:", error);
      toast.error(error.message || "Failed to import rules");
    } finally {
      setBulkImporting(false);
    }
  };

  const filteredRules = rules.filter(rule => {
    const matchesSearch = 
      rule.rule_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rule.rule_content.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (rule.statute_reference?.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = categoryFilter === "all" || rule.rule_category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const getRuleCounts = () => {
    const counts: Record<string, number> = {};
    rules.forEach(rule => {
      counts[rule.rule_category] = (counts[rule.rule_category] || 0) + 1;
    });
    return counts;
  };

  const ruleCounts = getRuleCounts();

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Enforcement Rules Library</h1>
            <p className="text-muted-foreground">
              Manage state-specific statutes, rules, and enforcement requirements
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setShowBulkImportDialog(true)}>
              <Upload className="h-4 w-4 mr-2" />
              Bulk Import
            </Button>
            <Button onClick={() => { resetForm(); setEditingRule(null); setShowAddDialog(true); }}>
              <Plus className="h-4 w-4 mr-2" />
              Add Rule
            </Button>
          </div>
        </div>

        {/* State Tabs */}
        <Tabs value={selectedState} onValueChange={setSelectedState}>
          <TabsList className="grid grid-cols-5 w-full max-w-2xl">
            {STATES.map(state => (
              <TabsTrigger key={state.code} value={state.code} className="relative">
                {state.code}
                {rules.length > 0 && selectedState === state.code && (
                  <Badge variant="secondary" className="ml-2 text-xs">
                    {rules.length}
                  </Badge>
                )}
              </TabsTrigger>
            ))}
          </TabsList>

          {STATES.map(state => (
            <TabsContent key={state.code} value={state.code} className="space-y-6">
              {/* Stats Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-3">
                      <Scale className="h-8 w-8 text-primary" />
                      <div>
                        <p className="text-2xl font-bold">{ruleCounts["garnishment"] || 0}</p>
                        <p className="text-sm text-muted-foreground">Garnishment Rules</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-3">
                      <FileText className="h-8 w-8 text-primary" />
                      <div>
                        <p className="text-2xl font-bold">{ruleCounts["execution"] || 0}</p>
                        <p className="text-sm text-muted-foreground">Execution Rules</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-3">
                      <Building2 className="h-8 w-8 text-primary" />
                      <div>
                        <p className="text-2xl font-bold">{ruleCounts["liens"] || 0}</p>
                        <p className="text-sm text-muted-foreground">Lien Rules</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-3">
                      <BookOpen className="h-8 w-8 text-primary" />
                      <div>
                        <p className="text-2xl font-bold">{rules.length}</p>
                        <p className="text-sm text-muted-foreground">Total Rules</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Filters */}
              <Card>
                <CardHeader>
                  <CardTitle>{state.name} Enforcement Rules</CardTitle>
                  <CardDescription>
                    Statutes and requirements for judgment enforcement in {state.name}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-col md:flex-row gap-4">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search rules, statutes..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                    <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                      <SelectTrigger className="w-full md:w-48">
                        <SelectValue placeholder="All Categories" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Categories</SelectItem>
                        {RULE_CATEGORIES.map(cat => (
                          <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Rules Table */}
                  {loading ? (
                    <div className="text-center py-8 text-muted-foreground">Loading rules...</div>
                  ) : filteredRules.length === 0 ? (
                    <div className="text-center py-8">
                      <BookOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                      <p className="text-muted-foreground">
                        {searchTerm || categoryFilter !== "all" 
                          ? "No rules match your search" 
                          : `No rules added for ${state.name} yet`}
                      </p>
                      <Button 
                        variant="outline" 
                        className="mt-4"
                        onClick={() => { resetForm(); setEditingRule(null); setShowAddDialog(true); }}
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add First Rule
                      </Button>
                    </div>
                  ) : (
                    <div className="rounded-md border">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Category</TableHead>
                            <TableHead>Rule Name</TableHead>
                            <TableHead>Statute Reference</TableHead>
                            <TableHead className="hidden md:table-cell">Summary</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {filteredRules.map((rule) => (
                            <TableRow key={rule.id}>
                              <TableCell>
                                <Badge variant="outline" className="capitalize">
                                  {rule.rule_category.replace("_", " ")}
                                </Badge>
                              </TableCell>
                              <TableCell className="font-medium">{rule.rule_name}</TableCell>
                              <TableCell>
                                {rule.statute_reference && (
                                  <span className="text-sm text-muted-foreground">
                                    {rule.statute_reference}
                                  </span>
                                )}
                              </TableCell>
                              <TableCell className="hidden md:table-cell max-w-xs truncate">
                                {rule.rule_summary || rule.rule_content.slice(0, 100) + "..."}
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex justify-end gap-2">
                                  {rule.source_url && (
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      onClick={() => window.open(rule.source_url!, "_blank")}
                                    >
                                      <ExternalLink className="h-4 w-4" />
                                    </Button>
                                  )}
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => openEditDialog(rule)}
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleDeleteRule(rule.id)}
                                  >
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          ))}
        </Tabs>

        {/* Add/Edit Dialog */}
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingRule ? "Edit Rule" : "Add New Rule"}</DialogTitle>
              <DialogDescription>
                Add a statute, rule, or requirement for {STATES.find(s => s.code === selectedState)?.name}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Category *</Label>
                  <Select 
                    value={formData.rule_category} 
                    onValueChange={(v) => setFormData({ ...formData, rule_category: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {RULE_CATEGORIES.map(cat => (
                        <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Statute Reference</Label>
                  <Input
                    placeholder="e.g., Minn. Stat. 571.71"
                    value={formData.statute_reference}
                    onChange={(e) => setFormData({ ...formData, statute_reference: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <Label>Rule Name *</Label>
                <Input
                  placeholder="e.g., Wage Garnishment Maximum"
                  value={formData.rule_name}
                  onChange={(e) => setFormData({ ...formData, rule_name: e.target.value })}
                />
              </div>
              <div>
                <Label>Rule Content / Full Text *</Label>
                <Textarea
                  placeholder="Paste the full statute text or rule description..."
                  value={formData.rule_content}
                  onChange={(e) => setFormData({ ...formData, rule_content: e.target.value })}
                  rows={8}
                />
              </div>
              <div>
                <Label>Summary (Plain English)</Label>
                <Textarea
                  placeholder="Brief summary for quick reference..."
                  value={formData.rule_summary}
                  onChange={(e) => setFormData({ ...formData, rule_summary: e.target.value })}
                  rows={3}
                />
              </div>
              <div>
                <Label>Source URL</Label>
                <Input
                  placeholder="https://www.revisor.mn.gov/statutes/cite/571.71"
                  value={formData.source_url}
                  onChange={(e) => setFormData({ ...formData, source_url: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowAddDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleSaveRule}>
                {editingRule ? "Save Changes" : "Add Rule"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Bulk Import Dialog */}
        <Dialog open={showBulkImportDialog} onOpenChange={setShowBulkImportDialog}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Bulk Import Rules</DialogTitle>
              <DialogDescription>
                Paste statute text or multiple rules for {STATES.find(s => s.code === selectedState)?.name}. 
                Separate each rule with a blank line.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Category for Imported Rules</Label>
                <Select 
                  value={bulkImportCategory} 
                  onValueChange={setBulkImportCategory}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {RULE_CATEGORIES.map(cat => (
                      <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Paste Rules Text</Label>
                <Textarea
                  placeholder="Paste statutes, rules, or instructions here. Separate different rules/statutes with blank lines.

Example:
Minn. Stat. 571.71 - Garnishment Summons
The garnishment summons must be served on the garnishee within 60 days of issuance...

Minn. Stat. 571.72 - Garnishee's Disclosure
Within 20 days after service of the garnishment summons..."
                  value={bulkImportText}
                  onChange={(e) => setBulkImportText(e.target.value)}
                  rows={15}
                  className="font-mono text-sm"
                />
              </div>
              <div className="text-sm text-muted-foreground">
                <p><strong>Tips for bulk import:</strong></p>
                <ul className="list-disc ml-4 mt-1">
                  <li>Separate each rule with one or more blank lines</li>
                  <li>Include statute references like "Minn. Stat. 571.71" - they'll be auto-detected</li>
                  <li>The first line of each section becomes the rule name</li>
                  <li>You can edit imported rules individually afterward</li>
                </ul>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowBulkImportDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleBulkImport} disabled={bulkImporting || !bulkImportText.trim()}>
                {bulkImporting ? "Importing..." : "Import Rules"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
