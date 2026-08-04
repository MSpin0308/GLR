import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Search, Edit, Trash2, ExternalLink, FileText, Upload, CheckCircle, Bot, X, Tag } from "lucide-react";

interface EnforcementForm {
  id: string;
  state_code: string;
  county: string | null;
  form_category: string;
  form_number: string | null;
  form_name: string;
  form_purpose: string | null;
  official_form_url: string | null;
  storage_path: string | null;
  is_official_required: boolean;
  is_fillable_pdf: boolean;
  can_ai_generate: boolean;
  enforcement_types: string[];
  tags: string[] | null;
  is_active: boolean;
  created_at: string;
}

const STATES = [
  { code: "MN", name: "Minnesota" },
  { code: "MI", name: "Michigan" },
  { code: "IL", name: "Illinois" },
  { code: "WI", name: "Wisconsin" },
  { code: "IN", name: "Indiana" },
];

const FORM_CATEGORIES = [
  { value: "official_state", label: "Official State Form" },
  { value: "official_county", label: "Official County Form" },
  { value: "motion", label: "Motion" },
  { value: "order", label: "Order" },
  { value: "notice", label: "Notice" },
  { value: "affidavit", label: "Affidavit" },
  { value: "letter", label: "Letter" },
  { value: "discovery", label: "Discovery" },
];

const ENFORCEMENT_TYPES = [
  "judgment_docketing",
  "asset_discovery",
  "wage_garnishment",
  "bank_levy",
  "property_levy",
  "real_estate_lien",
  "vehicle_levy",
  "business_asset_levy",
  "turnover",
  "receivership",
  "contempt",
  "foreign_judgment",
  "judgment_renewal",
];

const COMMON_TAGS = [
  "safe_deposit_box", "charging_order", "llc_interest", "ucc_lien",
  "keeper_levy", "till_tap", "debtor_exam", "financial_disclosure",
  "conciliation_court", "district_court", "subpoena", "deposition",
  "exemption", "garnishee", "writ", "service_of_process"
];

export default function EnforcementFormsManager() {
  const [selectedState, setSelectedState] = useState("MN");
  const [forms, setForms] = useState<EnforcementForm[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingForm, setEditingForm] = useState<EnforcementForm | null>(null);
  const [uploading, setUploading] = useState(false);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  
  // Form state
  const [formData, setFormData] = useState({
    form_category: "",
    form_number: "",
    form_name: "",
    form_purpose: "",
    official_form_url: "",
    county: "",
    is_official_required: false,
    is_fillable_pdf: false,
    can_ai_generate: false,
    enforcement_types: [] as string[],
    tags: [] as string[],
  });
  
  const [tagInput, setTagInput] = useState("");

  useEffect(() => {
    fetchForms();
  }, [selectedState]);

  const fetchForms = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("enforcement_forms")
        .select("*")
        .eq("state_code", selectedState)
        .eq("is_active", true)
        .order("form_category")
        .order("form_name");

      if (error) throw error;
      setForms(data || []);
    } catch (error: any) {
      console.error("Error fetching forms:", error);
      toast.error("Failed to load forms");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveForm = async () => {
    if (!formData.form_name || !formData.form_category) {
      toast.error("Please fill in all required fields");
      return;
    }

    setUploading(true);
    try {
      let storagePath = editingForm?.storage_path || null;

      // Upload PDF if provided
      if (pdfFile) {
        const fileName = `${selectedState}/${formData.form_category}/${Date.now()}_${pdfFile.name}`;
        const { error: uploadError } = await supabase.storage
          .from("enforcement-forms")
          .upload(fileName, pdfFile);
        
        if (uploadError) throw uploadError;
        storagePath = fileName;
      }

      const formRecord = {
        state_code: selectedState,
        form_category: formData.form_category,
        form_number: formData.form_number || null,
        form_name: formData.form_name,
        form_purpose: formData.form_purpose || null,
        official_form_url: formData.official_form_url || null,
        storage_path: storagePath,
        county: formData.county || null,
        is_official_required: formData.is_official_required,
        is_fillable_pdf: formData.is_fillable_pdf,
        can_ai_generate: formData.can_ai_generate,
        enforcement_types: formData.enforcement_types,
        tags: formData.tags.length > 0 ? formData.tags : null,
        is_active: true,
      };

      if (editingForm) {
        const { error } = await supabase
          .from("enforcement_forms")
          .update(formRecord)
          .eq("id", editingForm.id);
        if (error) throw error;
        toast.success("Form updated successfully");
      } else {
        const { error } = await supabase
          .from("enforcement_forms")
          .insert(formRecord);
        if (error) throw error;
        toast.success("Form added successfully");
      }

      setShowAddDialog(false);
      setEditingForm(null);
      resetForm();
      fetchForms();
    } catch (error: any) {
      console.error("Error saving form:", error);
      toast.error(error.message || "Failed to save form");
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteForm = async (id: string) => {
    if (!confirm("Are you sure you want to delete this form?")) return;
    
    try {
      const { error } = await supabase
        .from("enforcement_forms")
        .delete()
        .eq("id", id);
      if (error) throw error;
      toast.success("Form deleted");
      fetchForms();
    } catch (error: any) {
      toast.error("Failed to delete form");
    }
  };

  const resetForm = () => {
    setFormData({
      form_category: "",
      form_number: "",
      form_name: "",
      form_purpose: "",
      official_form_url: "",
      county: "",
      is_official_required: false,
      is_fillable_pdf: false,
      can_ai_generate: false,
      enforcement_types: [],
      tags: [],
    });
    setPdfFile(null);
    setTagInput("");
  };

  const openEditDialog = (form: EnforcementForm) => {
    setEditingForm(form);
    setFormData({
      form_category: form.form_category,
      form_number: form.form_number || "",
      form_name: form.form_name,
      form_purpose: form.form_purpose || "",
      official_form_url: form.official_form_url || "",
      county: form.county || "",
      is_official_required: form.is_official_required,
      is_fillable_pdf: form.is_fillable_pdf,
      can_ai_generate: form.can_ai_generate,
      enforcement_types: form.enforcement_types || [],
      tags: form.tags || [],
    });
    setTagInput("");
    setShowAddDialog(true);
  };

  const filteredForms = forms.filter(form => {
    const matchesSearch = 
      form.form_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (form.form_number?.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = categoryFilter === "all" || form.form_category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const toggleEnforcementType = (type: string) => {
    setFormData(prev => ({
      ...prev,
      enforcement_types: prev.enforcement_types.includes(type)
        ? prev.enforcement_types.filter(t => t !== type)
        : [...prev.enforcement_types, type]
    }));
  };

  const addTag = (tag: string) => {
    const trimmedTag = tag.trim().toLowerCase().replace(/\s+/g, "_");
    if (trimmedTag && !formData.tags.includes(trimmedTag)) {
      setFormData(prev => ({ ...prev, tags: [...prev.tags, trimmedTag] }));
    }
    setTagInput("");
  };

  const removeTag = (tag: string) => {
    setFormData(prev => ({ ...prev, tags: prev.tags.filter(t => t !== tag) }));
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Enforcement Forms Catalog</h1>
            <p className="text-muted-foreground">
              Manage official forms and document templates by state
            </p>
          </div>
          <Button onClick={() => { resetForm(); setEditingForm(null); setShowAddDialog(true); }}>
            <Plus className="h-4 w-4 mr-2" />
            Add Form
          </Button>
        </div>

        {/* State Tabs */}
        <Tabs value={selectedState} onValueChange={setSelectedState}>
          <TabsList className="grid grid-cols-5 w-full max-w-2xl">
            {STATES.map(state => (
              <TabsTrigger key={state.code} value={state.code}>
                {state.code}
              </TabsTrigger>
            ))}
          </TabsList>

          {STATES.map(state => (
            <TabsContent key={state.code} value={state.code} className="space-y-6">
              {/* Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-3">
                      <FileText className="h-8 w-8 text-primary" />
                      <div>
                        <p className="text-2xl font-bold">
                          {forms.filter(f => f.form_category.startsWith("official")).length}
                        </p>
                        <p className="text-sm text-muted-foreground">Official Forms</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-3">
                      <Bot className="h-8 w-8 text-primary" />
                      <div>
                        <p className="text-2xl font-bold">
                          {forms.filter(f => f.can_ai_generate).length}
                        </p>
                        <p className="text-sm text-muted-foreground">AI Generatable</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-3">
                      <CheckCircle className="h-8 w-8 text-primary" />
                      <div>
                        <p className="text-2xl font-bold">
                          {forms.filter(f => f.is_fillable_pdf).length}
                        </p>
                        <p className="text-sm text-muted-foreground">Fillable PDFs</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-3">
                      <FileText className="h-8 w-8 text-primary" />
                      <div>
                        <p className="text-2xl font-bold">{forms.length}</p>
                        <p className="text-sm text-muted-foreground">Total Forms</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Filters */}
              <Card>
                <CardHeader>
                  <CardTitle>{state.name} Form Catalog</CardTitle>
                  <CardDescription>
                    Official forms and document templates for {state.name}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-col md:flex-row gap-4">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search forms..."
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
                        {FORM_CATEGORIES.map(cat => (
                          <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Forms Table */}
                  {loading ? (
                    <div className="text-center py-8 text-muted-foreground">Loading forms...</div>
                  ) : filteredForms.length === 0 ? (
                    <div className="text-center py-8">
                      <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                      <p className="text-muted-foreground">
                        {searchTerm || categoryFilter !== "all" 
                          ? "No forms match your search" 
                          : `No forms added for ${state.name} yet`}
                      </p>
                      <Button 
                        variant="outline" 
                        className="mt-4"
                        onClick={() => { resetForm(); setEditingForm(null); setShowAddDialog(true); }}
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add First Form
                      </Button>
                    </div>
                  ) : (
                    <div className="rounded-md border">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Form</TableHead>
                            <TableHead>Category</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead className="hidden md:table-cell">Enforcement Types</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {filteredForms.map((form) => (
                            <TableRow key={form.id}>
                              <TableCell>
                                <div>
                                  <p className="font-medium">{form.form_name}</p>
                                  {form.form_number && (
                                    <p className="text-sm text-muted-foreground">{form.form_number}</p>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge variant="outline" className="capitalize">
                                  {form.form_category.replace(/_/g, " ")}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <div className="flex gap-1">
                                  {form.is_official_required && (
                                    <Badge variant="secondary" className="text-xs">Required</Badge>
                                  )}
                                  {form.is_fillable_pdf && (
                                    <Badge variant="default" className="text-xs">Fillable</Badge>
                                  )}
                                  {form.can_ai_generate && (
                                    <Badge className="text-xs bg-purple-500">AI</Badge>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell className="hidden md:table-cell">
                                <div className="flex flex-wrap gap-1">
                                  {form.enforcement_types?.slice(0, 2).map(type => (
                                    <Badge key={type} variant="outline" className="text-xs capitalize">
                                      {type.replace(/_/g, " ")}
                                    </Badge>
                                  ))}
                                  {(form.enforcement_types?.length || 0) > 2 && (
                                    <Badge variant="outline" className="text-xs">
                                      +{form.enforcement_types!.length - 2}
                                    </Badge>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex justify-end gap-2">
                                  {form.official_form_url && (
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      onClick={() => window.open(form.official_form_url!, "_blank")}
                                    >
                                      <ExternalLink className="h-4 w-4" />
                                    </Button>
                                  )}
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => openEditDialog(form)}
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleDeleteForm(form.id)}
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
              <DialogTitle>{editingForm ? "Edit Form" : "Add New Form"}</DialogTitle>
              <DialogDescription>
                Add a form entry for {STATES.find(s => s.code === selectedState)?.name}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Category *</Label>
                  <Select 
                    value={formData.form_category} 
                    onValueChange={(v) => setFormData({ ...formData, form_category: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {FORM_CATEGORIES.map(cat => (
                        <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Form Number</Label>
                  <Input
                    placeholder="e.g., JGM803"
                    value={formData.form_number}
                    onChange={(e) => setFormData({ ...formData, form_number: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <Label>Form Name *</Label>
                <Input
                  placeholder="e.g., Garnishment Summons and Exemption Notice"
                  value={formData.form_name}
                  onChange={(e) => setFormData({ ...formData, form_name: e.target.value })}
                />
              </div>
              <div>
                <Label>Form Purpose</Label>
                <Textarea
                  placeholder="When and why to use this form..."
                  value={formData.form_purpose}
                  onChange={(e) => setFormData({ ...formData, form_purpose: e.target.value })}
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Official Form URL</Label>
                  <Input
                    placeholder="https://mncourts.gov/..."
                    value={formData.official_form_url}
                    onChange={(e) => setFormData({ ...formData, official_form_url: e.target.value })}
                  />
                </div>
                <div>
                  <Label>County (if county-specific)</Label>
                  <Input
                    placeholder="e.g., Hennepin"
                    value={formData.county}
                    onChange={(e) => setFormData({ ...formData, county: e.target.value })}
                  />
                </div>
              </div>

              {/* PDF Upload */}
              <div>
                <Label>Upload PDF Form</Label>
                <div className="flex items-center gap-4 mt-2">
                  <Input
                    type="file"
                    accept=".pdf"
                    onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                  />
                  {pdfFile && (
                    <Badge variant="secondary">{pdfFile.name}</Badge>
                  )}
                </div>
              </div>

              {/* Toggles */}
              <div className="grid grid-cols-3 gap-4">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={formData.is_official_required}
                    onCheckedChange={(v) => setFormData({ ...formData, is_official_required: v })}
                  />
                  <Label>Official Required</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={formData.is_fillable_pdf}
                    onCheckedChange={(v) => setFormData({ ...formData, is_fillable_pdf: v })}
                  />
                  <Label>Fillable PDF</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={formData.can_ai_generate}
                    onCheckedChange={(v) => setFormData({ ...formData, can_ai_generate: v })}
                  />
                  <Label>AI Can Generate</Label>
                </div>
              </div>

              {/* Enforcement Types */}
              <div>
                <Label>Enforcement Types</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {ENFORCEMENT_TYPES.map(type => (
                    <Badge
                      key={type}
                      variant={formData.enforcement_types.includes(type) ? "default" : "outline"}
                      className="cursor-pointer capitalize"
                      onClick={() => toggleEnforcementType(type)}
                    >
                      {type.replace(/_/g, " ")}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Tags */}
              <div>
                <Label>Tags (for sub-type searching)</Label>
                <div className="flex flex-wrap gap-2 mt-2 mb-2">
                  {formData.tags.map(tag => (
                    <Badge key={tag} variant="secondary" className="flex items-center gap-1">
                      {tag.replace(/_/g, " ")}
                      <X 
                        className="h-3 w-3 cursor-pointer" 
                        onClick={() => removeTag(tag)} 
                      />
                    </Badge>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input
                    placeholder="Add custom tag..."
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addTag(tagInput);
                      }
                    }}
                  />
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm"
                    onClick={() => addTag(tagInput)}
                    disabled={!tagInput.trim()}
                  >
                    <Tag className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1 mt-2">
                  {COMMON_TAGS.filter(t => !formData.tags.includes(t)).slice(0, 8).map(tag => (
                    <Badge 
                      key={tag} 
                      variant="outline" 
                      className="cursor-pointer text-xs"
                      onClick={() => addTag(tag)}
                    >
                      + {tag.replace(/_/g, " ")}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowAddDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleSaveForm} disabled={uploading}>
                {uploading ? "Saving..." : (editingForm ? "Save Changes" : "Add Form")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
