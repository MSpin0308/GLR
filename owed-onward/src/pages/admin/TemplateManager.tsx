import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Upload, FileText, Loader2, Wrench, FolderUp, CheckCircle2, Eye, Download, Search, X, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import DocumentViewer from "@/components/DocumentViewer";

interface Template {
  id: string;
  name: string;
  category: string;
  document_type: string;
  description: string;
  requires_notary: boolean;
  is_active: boolean;
  created_at: string;
  storage_type: string;
  requires_court_filing: boolean;
  state: string | null;
}

export default function TemplateManager() {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showViewDialog, setShowViewDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<Template | null>(null);
  const [deletingTemplate, setDeletingTemplate] = useState<Template | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [viewingTemplate, setViewingTemplate] = useState<{ url: string; name: string; type: string } | null>(null);
  const [loadingView, setLoadingView] = useState(false);

  // Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterDocType, setFilterDocType] = useState<string>("all");
  const [filterState, setFilterState] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");

  // Upload form state
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<string>("letter");
  const [documentType, setDocumentType] = useState<string>("correspondence");
  const [state, setState] = useState<string>("universal");
  const [description, setDescription] = useState("");
  const [requiresNotary, setRequiresNotary] = useState(false);
  const [requiresCourtFiling, setRequiresCourtFiling] = useState(false);

  // Filtered templates
  const filteredTemplates = templates.filter((template) => {
    // Search by name
    if (searchQuery && !(template.name || "").toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }
    // Filter by category
    if (filterCategory !== "all" && template.category !== filterCategory) {
      return false;
    }
    // Filter by document type
    if (filterDocType !== "all" && template.document_type !== filterDocType) {
      return false;
    }
    // Filter by state
    if (filterState !== "all") {
      if (filterState === "universal" && template.state) {
        return false;
      } else if (filterState !== "universal" && template.state !== filterState) {
        return false;
      }
    }
    // Filter by status
    if (filterStatus !== "all") {
      if (filterStatus === "active" && !template.is_active) return false;
      if (filterStatus === "inactive" && template.is_active) return false;
    }
    return true;
  });

  // Get unique values for filter dropdowns
  const uniqueCategories = [...new Set(templates.map(t => t.category))].sort();
  const uniqueDocTypes = [...new Set(templates.map(t => t.document_type))].sort();
  const uniqueStates = [...new Set(templates.map(t => t.state).filter(Boolean))].sort();

  const clearFilters = () => {
    setSearchQuery("");
    setFilterCategory("all");
    setFilterDocType("all");
    setFilterState("all");
    setFilterStatus("all");
  };

  const hasActiveFilters = searchQuery || filterCategory !== "all" || filterDocType !== "all" || filterState !== "all" || filterStatus !== "all";

  useEffect(() => {
    fetchTemplates();
  }, []);

  // Smart filename parser
  const parseFilename = (filename: string) => {
    const baseName = (filename || "").replace('.docx', '');
    
    // Check if it's a state-specific template (e.g., MI-writ-garnishment)
    const stateMatch = baseName.match(/^(MI|MN|WI|IL|IN)-(.+)$/);
    if (stateMatch) {
      const [, stateCode, rest] = stateMatch;
      
      // Form (Court/Recorder Filed) Documents
      if (rest.includes('satisfaction-judgment') || rest.includes('satisfaction')) {
        return { state: stateCode, category: 'form', docType: 'satisfaction_of_judgment', name: `${stateCode} Satisfaction of Judgment`, requiresCourt: true };
      } else if (rest.includes('release-lien') || (rest.includes('release') && rest.includes('lien'))) {
        return { state: stateCode, category: 'form', docType: 'release_lien', name: `${stateCode} Release of Judgment Lien`, requiresCourt: false };
      } else if (rest.includes('abstract-judgment')) {
        return { state: stateCode, category: 'form', docType: 'abstract_judgment', name: `${stateCode} Abstract of Judgment`, requiresCourt: true };
      }
      // Enforcement Documents
      else if (rest.includes('writ-garnishment')) {
        return { state: stateCode, category: 'enforcement', docType: 'writ_garnishment', name: `${stateCode} Writ of Garnishment`, requiresCourt: true };
      } else if (rest.includes('employer-disclosure')) {
        return { state: stateCode, category: 'enforcement', docType: 'employer_disclosure', name: `${stateCode} Employer Disclosure`, requiresCourt: true };
      } else if (rest.includes('writ-execution')) {
        return { state: stateCode, category: 'enforcement', docType: 'writ_execution', name: `${stateCode} Writ of Execution`, requiresCourt: true };
      } else if (rest.includes('sheriff')) {
        return { state: stateCode, category: 'enforcement', docType: 'sheriff_levy_instructions', name: `${stateCode} Sheriff Levy Instructions`, requiresCourt: false };
      }
      // Discovery Documents
      else if (rest.includes('interrogatories')) {
        return { state: stateCode, category: 'discovery', docType: 'written_interrogatories', name: `${stateCode} Written Interrogatories`, requiresCourt: true };
      } else if (rest.includes('debtor-exam')) {
        return { state: stateCode, category: 'discovery', docType: 'order_debtor_examination', name: `${stateCode} Order for Debtor Examination`, requiresCourt: true };
      } else if (rest.includes('subpoena')) {
        return { state: stateCode, category: 'discovery', docType: 'subpoena_duces_tecum', name: `${stateCode} Subpoena Duces Tecum`, requiresCourt: true };
      } else if (rest.includes('turnover')) {
        return { state: stateCode, category: 'discovery', docType: 'motion_turnover_order', name: `${stateCode} Motion for Turnover Order`, requiresCourt: true };
      } else if (rest.includes('proof-of-service')) {
        return { state: stateCode, category: 'discovery', docType: 'proof_of_service', name: `${stateCode} Proof of Service`, requiresCourt: true };
      }
    }
    
    // Check if it's a universal template
    if (baseName.startsWith('universal-')) {
      const rest = baseName.replace('universal-', '');
      if (rest.includes('notice-debtor')) {
        return { state: 'Universal', category: 'correspondence', docType: 'notice_debtor', name: 'Universal Notice to Debtor', requiresCourt: false };
      } else if (rest.includes('bank-notice')) {
        return { state: 'Universal', category: 'correspondence', docType: 'bank_notice', name: 'Universal Bank Notice', requiresCourt: false };
      } else if (rest.includes('lien-notice')) {
        return { state: 'Universal', category: 'correspondence', docType: 'lien_notice', name: 'Universal Lien Notice', requiresCourt: false };
      }
    }
    
    // Check for ACK and REA templates
    if (baseName.toLowerCase().includes('ack') || baseName.toLowerCase().includes('acknowledgment')) {
      return { state: 'Universal', category: 'form', docType: 'acknowledgment_of_assignment', name: 'Acknowledgment of Assignment', requiresCourt: true };
    } else if (baseName.toLowerCase().includes('rea') || baseName.toLowerCase().includes('reassignment')) {
      return { state: 'Universal', category: 'form', docType: 'reassignment_of_judgment', name: 'Re-Assignment of Judgment', requiresCourt: true };
    }
    
    return null;
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      
      // Auto-populate fields based on filename
      const parsed = parseFilename(selectedFile.name);
      if (parsed) {
        setName(parsed.name);
        setCategory(parsed.category);
        setDocumentType(parsed.docType);
        setState(parsed.state);
        setRequiresCourtFiling(parsed.requiresCourt);
      }
    }
  };

  const fetchTemplates = async () => {
    try {
      const { data, error } = await supabase
        .from("document_templates")
        .select("*")
        .order("category", { ascending: true })
        .order("name", { ascending: true });

      if (error) throw error;
      setTemplates(data || []);
    } catch (error: any) {
      console.error("Error fetching templates:", error);
      toast.error("Failed to load templates");
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async () => {
    if (!file || !name) {
      toast.error("Please provide a file and template name");
      return;
    }

    setUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Upload file to storage
      const filePath = `templates/${category}/${Date.now()}_${file.name}`;
      const { error: uploadError } = await supabase.storage
        .from('document-templates')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      // Create template record
      const { error: dbError } = await supabase
        .from('document_templates')
        .insert({
          name,
          category,
          document_type: documentType,
          template_file_path: filePath,
          description,
          requires_notary: requiresNotary,
          state: state && state !== 'universal' ? state : null,
          requires_court_filing: requiresCourtFiling,
          michigan_specific: state === 'MI' || false,
          created_by: user.id,
          merge_fields: []
        });

      if (dbError) throw dbError;

      toast.success("Template uploaded successfully!");
      setShowUploadDialog(false);
      resetForm();
      fetchTemplates();
    } catch (error: any) {
      console.error("Upload error:", error);
      toast.error(error.message || "Failed to upload template");
    } finally {
      setUploading(false);
    }
  };

  const resetForm = () => {
    setFile(null);
    setName("");
    setCategory("letter");
    setDocumentType("correspondence");
    setDescription("");
    setRequiresNotary(false);
    setState("universal");
    setRequiresCourtFiling(false);
  };

  const openEditDialog = (template: Template) => {
    setEditingTemplate(template);
    setName(template.name);
    setCategory(template.category);
    setDocumentType(template.document_type);
    setDescription(template.description || "");
    setRequiresNotary(template.requires_notary);
    setState(template.state || "universal");
    setRequiresCourtFiling(template.requires_court_filing || false);
    setShowEditDialog(true);
  };

  const handleEdit = async () => {
    if (!editingTemplate || !name) {
      toast.error("Please provide a template name");
      return;
    }

    setUploading(true);
    try {
      const { error } = await supabase
        .from('document_templates')
        .update({
          name,
          category,
          document_type: documentType,
          description,
          requires_notary: requiresNotary,
          state: state && state !== 'universal' ? state : null,
          requires_court_filing: requiresCourtFiling,
          michigan_specific: state === 'MI' || false,
        })
        .eq('id', editingTemplate.id);

      if (error) throw error;

      toast.success("Template updated successfully!");
      setShowEditDialog(false);
      setEditingTemplate(null);
      resetForm();
      fetchTemplates();
    } catch (error: any) {
      console.error("Update error:", error);
      toast.error(error.message || "Failed to update template");
    } finally {
      setUploading(false);
    }
  };

  const toggleActive = async (templateId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('document_templates')
        .update({ is_active: !currentStatus })
        .eq('id', templateId);

      if (error) throw error;

      toast.success(`Template ${!currentStatus ? 'activated' : 'deactivated'}`);
      fetchTemplates();
    } catch (error: any) {
      console.error("Error toggling template:", error);
      toast.error("Failed to update template");
    }
  };

  const openDeleteDialog = (template: Template) => {
    setDeletingTemplate(template);
    setShowDeleteDialog(true);
  };

  const handleDelete = async () => {
    if (!deletingTemplate) return;

    setDeleting(true);
    try {
      // First, try to delete from storage if it's a file-based template
      const filePath = (deletingTemplate as any).template_file_path;
      if (filePath && deletingTemplate.storage_type !== 'database') {
        const { error: storageError } = await supabase.storage
          .from('document-templates')
          .remove([filePath]);
        
        if (storageError) {
          console.warn("Storage deletion warning:", storageError);
          // Continue anyway - file might not exist
        }
      }

      // Delete from database
      const { error: dbError } = await supabase
        .from('document_templates')
        .delete()
        .eq('id', deletingTemplate.id);

      if (dbError) throw dbError;

      toast.success("Template permanently deleted");
      setShowDeleteDialog(false);
      setDeletingTemplate(null);
      fetchTemplates();
    } catch (error: any) {
      console.error("Delete error:", error);
      toast.error(error.message || "Failed to delete template");
    } finally {
      setDeleting(false);
    }
  };

  const viewTemplate = async (template: Template) => {
    try {
      setLoadingView(true);
      
      if (template.storage_type === 'database') {
        // For database-stored templates, we'd need to generate a preview
        toast.info("Database templates can be edited but not previewed directly");
        navigate(`/admin/template-editor/${template.id}`);
        return;
      }

      // For file-based templates, use the template_file_path directly
      const filePath = (template as any).template_file_path;
      
      if (!filePath) {
        toast.error("Template file path not found");
        return;
      }

      // Get signed URL for the file using the exact path
      const { data: urlData, error: urlError } = await supabase
        .storage
        .from('document-templates')
        .createSignedUrl(filePath, 3600); // 1 hour expiry

      if (urlError) throw urlError;

      setViewingTemplate({
        url: urlData.signedUrl,
        name: template.name,
        type: filePath.endsWith('.pdf') ? 'pdf' : 'docx'
      });
      setShowViewDialog(true);
    } catch (error: any) {
      console.error("View error:", error);
      toast.error(error.message || "Failed to load template for viewing");
    } finally {
      setLoadingView(false);
    }
  };

  const downloadTemplate = async (template: Template) => {
    try {
      if (template.storage_type === 'database') {
        toast.info("Database templates cannot be downloaded directly");
        return;
      }

      const filePath = (template as any).template_file_path;
      
      if (!filePath) {
        toast.error("Template file path not found");
        return;
      }

      const { data: urlData, error: urlError } = await supabase
        .storage
        .from('document-templates')
        .createSignedUrl(filePath, 60);

      if (urlError) throw urlError;

      // Trigger download
      const link = document.createElement('a');
      link.href = urlData.signedUrl;
      link.download = template.name + (filePath.endsWith('.pdf') ? '.pdf' : '.docx');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast.success("Download started");
    } catch (error: any) {
      console.error("Download error:", error);
      toast.error(error.message || "Failed to download template");
    }
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Document Template Manager</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Manage document templates for automated generation
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate("/admin/templates/verify")}>
              <CheckCircle2 className="h-4 w-4 mr-2" />
              Verify Templates
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate("/admin/templates/upload")}>
              <FolderUp className="h-4 w-4 mr-2" />
              Upload Multi-Case
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate("/admin/templates/fix-backslashes")}>
              <Wrench className="h-4 w-4 mr-2" />
              Fix Backslashes
            </Button>
            <Button onClick={() => setShowUploadDialog(true)}>
              <Upload className="h-4 w-4 mr-2" />
              Upload Template
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* Filter Bar */}
          <div className="mb-6 space-y-4">
            <div className="flex flex-wrap gap-3 items-end">
              {/* Search */}
              <div className="flex-1 min-w-[200px]">
                <Label className="text-xs text-muted-foreground mb-1 block">Search</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by name..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>

              {/* Category Filter */}
              <div className="w-[150px]">
                <Label className="text-xs text-muted-foreground mb-1 block">Category</Label>
                <Select value={filterCategory} onValueChange={setFilterCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {uniqueCategories.map((cat) => (
                      <SelectItem key={cat} value={cat} className="capitalize">
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Document Type Filter */}
              <div className="w-[180px]">
                <Label className="text-xs text-muted-foreground mb-1 block">Document Type</Label>
                <Select value={filterDocType} onValueChange={setFilterDocType}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Types" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    {uniqueDocTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {(type || '').replace(/_/g, ' ')}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* State Filter */}
              <div className="w-[130px]">
                <Label className="text-xs text-muted-foreground mb-1 block">State</Label>
                <Select value={filterState} onValueChange={setFilterState}>
                  <SelectTrigger>
                    <SelectValue placeholder="All States" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All States</SelectItem>
                    <SelectItem value="universal">Universal</SelectItem>
                    {uniqueStates.map((st) => (
                      <SelectItem key={st} value={st!}>
                        {st}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Status Filter */}
              <div className="w-[120px]">
                <Label className="text-xs text-muted-foreground mb-1 block">Status</Label>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Clear Filters */}
              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters} className="h-10">
                  <X className="h-4 w-4 mr-1" />
                  Clear
                </Button>
              )}
            </div>

            {/* Results Count */}
            <div className="text-sm text-muted-foreground">
              Showing {filteredTemplates.length} of {templates.length} templates
              {hasActiveFilters && " (filtered)"}
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : filteredTemplates.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>{hasActiveFilters ? "No templates match your filters" : "No templates found"}</p>
              {hasActiveFilters && (
                <Button variant="link" onClick={clearFilters} className="mt-2">
                  Clear filters
                </Button>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>State</TableHead>
                  <TableHead>Storage</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTemplates.map((template) => (
                  <TableRow key={template.id}>
                    <TableCell className="font-medium">{template.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {template.category}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">{template.document_type}</TableCell>
                    <TableCell>
                      {template.state ? (
                        <Badge variant="secondary">{template.state}</Badge>
                      ) : (
                        <Badge variant="outline">Universal</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={template.storage_type === 'database' ? 'default' : 'outline'}>
                        {template.storage_type === 'database' ? 'Database' : 'File (.docx)'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={template.is_active ? "default" : "secondary"}>
                        {template.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {new Date(template.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => viewTemplate(template)}
                          disabled={loadingView}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => downloadTemplate(template)}
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                        {template.storage_type === 'database' ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => navigate(`/admin/template-editor/${template.id}`)}
                          >
                            Edit
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => openEditDialog(template)}
                          >
                            Edit
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => toggleActive(template.id, template.is_active)}
                        >
                          {template.is_active ? "Deactivate" : "Activate"}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive hover:text-destructive"
                          onClick={() => openDeleteDialog(template)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Upload Dialog */}
      <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Upload Document Template</DialogTitle>
            <DialogDescription>
              Upload a .doc or .docx template file with merge fields
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="file-upload">Template File (.doc or .docx) *</Label>
              <Input
                id="file-upload"
                type="file"
                accept=".doc,.docx"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </div>
            <div>
              <Label htmlFor="template-name">Template Name *</Label>
              <Input
                id="template-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Payment Plan Agreement"
              />
            </div>
            <div>
              <Label htmlFor="category">Category *</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger id="category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="contract">Contract</SelectItem>
                  <SelectItem value="form">Form (Court/Recorder Filed)</SelectItem>
                  <SelectItem value="enforcement">Enforcement</SelectItem>
                  <SelectItem value="discovery">Discovery</SelectItem>
                  <SelectItem value="correspondence">Correspondence</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="doc-type">Document Type *</Label>
              <Select value={documentType} onValueChange={setDocumentType}>
                <SelectTrigger id="doc-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {/* Contract Types */}
                  <SelectItem value="assignment_of_judgment">Assignment of Judgment (Contract)</SelectItem>
                  <SelectItem value="purchase_contract">Purchase Contract (Outright)</SelectItem>
                  <SelectItem value="assignment_contract">Master Assignment Agreement</SelectItem>
                  <SelectItem value="referral_agreement">Referral Agreement</SelectItem>
                  <SelectItem value="schedule_a">Schedule A Add-On</SelectItem>
                  <SelectItem value="settlement_agreement">Settlement Agreement</SelectItem>
                  
                  {/* Form Types (Court/Recorder Filed) */}
                  <SelectItem value="acknowledgment_of_assignment">Acknowledgment of Assignment</SelectItem>
                  <SelectItem value="reassignment_of_judgment">Re-Assignment of Judgment</SelectItem>
                  <SelectItem value="abstract_judgment">Abstract of Judgment</SelectItem>
                  <SelectItem value="satisfaction_of_judgment">Satisfaction of Judgment</SelectItem>
                  <SelectItem value="release_lien">Release of Judgment Lien</SelectItem>
                  
                  {/* Enforcement Types */}
                  <SelectItem value="writ_garnishment">Writ of Garnishment</SelectItem>
                  <SelectItem value="writ_execution">Writ of Execution</SelectItem>
                  <SelectItem value="employer_disclosure">Employer Disclosure</SelectItem>
                  <SelectItem value="bank_levy_notice">Bank Levy Notice</SelectItem>
                  <SelectItem value="notification_letter">Debtor Notification Letter</SelectItem>
                  <SelectItem value="sheriff_levy_instructions">Sheriff Levy Instructions</SelectItem>
                  <SelectItem value="service_instructions_cover">Service Instructions Cover</SelectItem>
                  
                  {/* Discovery Types */}
                  <SelectItem value="written_interrogatories">Written Interrogatories</SelectItem>
                  <SelectItem value="order_debtor_examination">Order for Debtor Examination</SelectItem>
                  <SelectItem value="subpoena_duces_tecum">Subpoena Duces Tecum</SelectItem>
                  <SelectItem value="motion_turnover_order">Motion for Turnover Order</SelectItem>
                  <SelectItem value="proof_of_service">Proof of Service</SelectItem>
                  
                  {/* Correspondence Types */}
                  <SelectItem value="initial_demand_letter">Initial Demand Letter</SelectItem>
                  <SelectItem value="reminder_letter">Reminder Letter</SelectItem>
                  <SelectItem value="final_notice_letter">Final Notice Letter</SelectItem>
                  <SelectItem value="enforcement_notice_letter">Enforcement Notice Letter</SelectItem>
                  <SelectItem value="notice_debtor">Notice to Debtor</SelectItem>
                  <SelectItem value="bank_notice">Bank Notice</SelectItem>
                  <SelectItem value="lien_notice">Lien Notice</SelectItem>
                  
                  {/* Other */}
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief description of the template..."
                rows={3}
              />
            </div>
            <div>
              <Label htmlFor="state">State (leave blank for universal)</Label>
              <Select value={state} onValueChange={setState}>
                <SelectTrigger id="state">
                  <SelectValue placeholder="Select state (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="universal">Universal (All States)</SelectItem>
                  <SelectItem value="MI">Michigan (MI)</SelectItem>
                  <SelectItem value="WI">Wisconsin (WI)</SelectItem>
                  <SelectItem value="MN">Minnesota (MN)</SelectItem>
                  <SelectItem value="IN">Indiana (IN)</SelectItem>
                  <SelectItem value="IL">Illinois (IL)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="requires-notary"
                checked={requiresNotary}
                onCheckedChange={(checked) => setRequiresNotary(checked as boolean)}
              />
              <Label htmlFor="requires-notary" className="font-normal">
                Requires Notarization
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="requires-court-filing"
                checked={requiresCourtFiling}
                onCheckedChange={(checked) => setRequiresCourtFiling(checked as boolean)}
              />
              <Label htmlFor="requires-court-filing" className="font-normal">
                Requires Court Filing
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowUploadDialog(false)} disabled={uploading}>
              Cancel
            </Button>
            <Button onClick={handleUpload} disabled={uploading || !file || !name}>
              {uploading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                "Upload Template"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Dialog */}
      <Dialog open={showViewDialog} onOpenChange={setShowViewDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>View Template: {viewingTemplate?.name}</DialogTitle>
            <DialogDescription>
              Preview of the document template
            </DialogDescription>
          </DialogHeader>
          {viewingTemplate && (
            <DocumentViewer 
              fileUrl={viewingTemplate.url}
              fileName={viewingTemplate.name}
              fileType={viewingTemplate.type as 'pdf' | 'docx' | 'unknown'}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-destructive">Delete Template Permanently</DialogTitle>
            <DialogDescription>
              Are you sure you want to permanently delete "<strong>{deletingTemplate?.name}</strong>"? 
              This action cannot be undone. The template file and all associated metadata will be removed.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete Permanently"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Document Template</DialogTitle>
            <DialogDescription>
              Update template properties and settings
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-template-name">Template Name *</Label>
              <Input
                id="edit-template-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Payment Plan Agreement"
              />
            </div>
            <div>
              <Label htmlFor="edit-category">Category *</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger id="edit-category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="contract">Contract</SelectItem>
                  <SelectItem value="form">Form (Court/Recorder Filed)</SelectItem>
                  <SelectItem value="enforcement">Enforcement</SelectItem>
                  <SelectItem value="discovery">Discovery</SelectItem>
                  <SelectItem value="correspondence">Correspondence</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="edit-doc-type">Document Type *</Label>
              <Select value={documentType} onValueChange={setDocumentType}>
                <SelectTrigger id="edit-doc-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {/* Contract Types */}
                  <SelectItem value="assignment_of_judgment">Assignment of Judgment (Contract)</SelectItem>
                  <SelectItem value="purchase_contract">Purchase Contract (Outright)</SelectItem>
                  <SelectItem value="assignment_contract">Master Assignment Agreement</SelectItem>
                  <SelectItem value="referral_agreement">Referral Agreement</SelectItem>
                  <SelectItem value="schedule_a">Schedule A Add-On</SelectItem>
                  <SelectItem value="settlement_agreement">Settlement Agreement</SelectItem>
                  
                  {/* Form Types (Court/Recorder Filed) */}
                  <SelectItem value="acknowledgment_of_assignment">Acknowledgment of Assignment</SelectItem>
                  <SelectItem value="reassignment_of_judgment">Re-Assignment of Judgment</SelectItem>
                  <SelectItem value="abstract_judgment">Abstract of Judgment</SelectItem>
                  <SelectItem value="satisfaction_of_judgment">Satisfaction of Judgment</SelectItem>
                  <SelectItem value="release_lien">Release of Judgment Lien</SelectItem>
                  
                  {/* Enforcement Types */}
                  <SelectItem value="writ_garnishment">Writ of Garnishment</SelectItem>
                  <SelectItem value="writ_execution">Writ of Execution</SelectItem>
                  <SelectItem value="employer_disclosure">Employer Disclosure</SelectItem>
                  <SelectItem value="bank_levy_notice">Bank Levy Notice</SelectItem>
                  <SelectItem value="notification_letter">Debtor Notification Letter</SelectItem>
                  <SelectItem value="sheriff_levy_instructions">Sheriff Levy Instructions</SelectItem>
                  <SelectItem value="service_instructions_cover">Service Instructions Cover</SelectItem>
                  
                  {/* Discovery Types */}
                  <SelectItem value="written_interrogatories">Written Interrogatories</SelectItem>
                  <SelectItem value="order_debtor_examination">Order for Debtor Examination</SelectItem>
                  <SelectItem value="subpoena_duces_tecum">Subpoena Duces Tecum</SelectItem>
                  <SelectItem value="motion_turnover_order">Motion for Turnover Order</SelectItem>
                  <SelectItem value="proof_of_service">Proof of Service</SelectItem>
                  
                  {/* Correspondence Types */}
                  <SelectItem value="initial_demand_letter">Initial Demand Letter</SelectItem>
                  <SelectItem value="reminder_letter">Reminder Letter</SelectItem>
                  <SelectItem value="final_notice_letter">Final Notice Letter</SelectItem>
                  <SelectItem value="enforcement_notice_letter">Enforcement Notice Letter</SelectItem>
                  <SelectItem value="notice_debtor">Notice to Debtor</SelectItem>
                  <SelectItem value="bank_notice">Bank Notice</SelectItem>
                  <SelectItem value="lien_notice">Lien Notice</SelectItem>
                  
                  {/* Other */}
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief description of the template..."
                rows={3}
              />
            </div>
            <div>
              <Label htmlFor="edit-state">State (leave blank for universal)</Label>
              <Select value={state} onValueChange={setState}>
                <SelectTrigger id="edit-state">
                  <SelectValue placeholder="Select state (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="universal">Universal (All States)</SelectItem>
                  <SelectItem value="MI">Michigan (MI)</SelectItem>
                  <SelectItem value="WI">Wisconsin (WI)</SelectItem>
                  <SelectItem value="MN">Minnesota (MN)</SelectItem>
                  <SelectItem value="IN">Indiana (IN)</SelectItem>
                  <SelectItem value="IL">Illinois (IL)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="edit-requires-notary"
                checked={requiresNotary}
                onCheckedChange={(checked) => setRequiresNotary(checked as boolean)}
              />
              <Label htmlFor="edit-requires-notary" className="font-normal">
                Requires Notarization
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="edit-requires-court-filing"
                checked={requiresCourtFiling}
                onCheckedChange={(checked) => setRequiresCourtFiling(checked as boolean)}
              />
              <Label htmlFor="edit-requires-court-filing" className="font-normal">
                Requires Court Filing
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)} disabled={uploading}>
              Cancel
            </Button>
            <Button onClick={handleEdit} disabled={uploading || !name}>
              {uploading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                "Update Template"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </DashboardLayout>
  );
}
