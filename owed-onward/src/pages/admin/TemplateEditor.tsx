import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Save, Eye, FileText, Code } from "lucide-react";
import { SUPPORTED_STATES } from "@/lib/stateConfig";
import { sanitizeHtml } from "@/lib/utils";

interface Template {
  id: string;
  name: string;
  category: string;
  document_type: string;
  description: string | null;
  state: string | null;
  storage_type: string;
  requires_court_filing: boolean;
  template_content: string | null;
  template_file_path: string;
  merge_fields: any;
  is_active: boolean;
  version: number;
}

const MERGE_FIELDS = [
  { category: "Case Info", fields: ["case_number", "court_name", "judgment_date", "judgment_amount", "balance_principal", "balance_interest", "balance_costs", "balance_total"] },
  { category: "Debtor", fields: ["debtor_name", "debtor_address", "debtor_city", "debtor_state", "debtor_zip", "debtor_ssn_last4", "debtor_phone", "debtor_email"] },
  { category: "Creditor", fields: ["creditor_name", "organization_name", "creditor_address", "creditor_city", "creditor_state", "creditor_zip", "creditor_phone", "creditor_email"] },
  { category: "Enforcement", fields: ["employer_name", "employer_address", "bank_name", "bank_address", "property_address", "garnishment_percentage", "periodic_amount", "levy_amount", "response_due_date"] },
  { category: "State-Specific", fields: ["state_exemption_text", "state_interest_rate", "state_garnishment_cap", "state_filing_fee", "state_renewal_period"] },
];

export default function TemplateEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [template, setTemplate] = useState<Template | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("edit");
  
  // Form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [state, setState] = useState<string | null>(null);
  const [content, setContent] = useState("");
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (id) {
      fetchTemplate();
    }
  }, [id]);

  const fetchTemplate = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("document_templates")
        .select("*")
        .eq("id", id)
        .single();

      if (error) throw error;

      setTemplate(data);
      setName(data.name);
      setDescription(data.description || "");
      setState(data.state);
      setContent(data.template_content || "");
      setIsActive(data.is_active);
    } catch (error: any) {
      console.error("Error fetching template:", error);
      toast.error("Failed to load template");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!template) return;

    try {
      setSaving(true);
      
      const { data: { user } } = await supabase.auth.getUser();
      
      const updates = {
        name,
        description,
        state,
        template_content: content,
        is_active: isActive,
        version: (template.version || 1) + 1,
        last_edited_by: user?.id,
        last_edited_at: new Date().toISOString(),
      };

      const { error } = await supabase
        .from("document_templates")
        .update(updates)
        .eq("id", id);

      if (error) throw error;

      toast.success("Template saved successfully");
      fetchTemplate(); // Refresh
    } catch (error: any) {
      console.error("Error saving template:", error);
      toast.error("Failed to save template");
    } finally {
      setSaving(false);
    }
  };

  const insertMergeField = (field: string) => {
    const textarea = document.querySelector('textarea[name="content"]') as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = content;
    const before = text.substring(0, start);
    const after = text.substring(end);
    const mergeField = `{{${field}}}`;

    setContent(before + mergeField + after);
    
    // Set cursor position after inserted text
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + mergeField.length, start + mergeField.length);
    }, 0);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading template...</p>
        </div>
      </div>
    );
  }

  if (!template) {
    return (
      <DashboardLayout userRole="admin">
        <Card>
          <CardContent className="py-8">
            <p className="text-center text-muted-foreground">Template not found</p>
            <div className="flex justify-center mt-4">
              <Button onClick={() => navigate("/admin/templates")}>
                Back to Templates
              </Button>
            </div>
          </CardContent>
        </Card>
      </DashboardLayout>
    );
  }

  // Only allow editing database-stored templates
  if (template.storage_type !== 'database') {
    return (
      <DashboardLayout userRole="admin">
        <Card>
          <CardContent className="py-8">
            <p className="text-center text-muted-foreground">
              This template is stored as a file and cannot be edited here.
              {template.requires_court_filing && " Court-filed forms must be edited as .docx files."}
            </p>
            <div className="flex justify-center mt-4">
              <Button onClick={() => navigate("/admin/templates")}>
                Back to Templates
              </Button>
            </div>
          </CardContent>
        </Card>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">{template.name}</h1>
          <p className="text-muted-foreground">Version {template.version}</p>
        </div>
        <Button onClick={handleSave} disabled={saving}>
          <Save className="mr-2 h-4 w-4" />
          {saving ? "Saving..." : "Save Changes"}
        </Button>
      </div>

      {/* Template Info Card */}
      <Card>
        <CardHeader>
          <CardTitle>Template Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">Template Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="state">State (optional for universal templates)</Label>
              <Select value={state || "universal"} onValueChange={(val) => setState(val === "universal" ? null : val)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="universal">Universal (All States)</SelectItem>
                  {SUPPORTED_STATES.map((s) => (
                    <SelectItem key={s.code} value={s.code}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
            />
          </div>
        </CardContent>
      </Card>

      {/* Editor Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="edit">
            <Code className="mr-2 h-4 w-4" />
            Edit
          </TabsTrigger>
          <TabsTrigger value="preview">
            <Eye className="mr-2 h-4 w-4" />
            Preview
          </TabsTrigger>
          <TabsTrigger value="fields">
            <FileText className="mr-2 h-4 w-4" />
            Merge Fields
          </TabsTrigger>
        </TabsList>

        <TabsContent value="edit" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Template Content</CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                name="content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={20}
                className="font-mono text-sm"
                placeholder="Enter your template content here. Use {{field_name}} for merge fields."
              />
              <p className="text-sm text-muted-foreground mt-2">
                Tip: Click on merge fields in the "Merge Fields" tab to insert them at cursor position.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="preview">
          <Card>
            <CardHeader>
              <CardTitle>Preview (with sample data)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="prose max-w-none bg-background p-6 border rounded-lg">
                <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(content) }} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="fields">
          <Card>
            <CardHeader>
              <CardTitle>Available Merge Fields</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {MERGE_FIELDS.map(({ category, fields }) => (
                <div key={category}>
                  <h3 className="font-semibold mb-3">{category}</h3>
                  <div className="grid grid-cols-3 gap-2">
                    {fields.map((field) => (
                      <Button
                        key={field}
                        variant="outline"
                        size="sm"
                        onClick={() => insertMergeField(field)}
                        className="justify-start font-mono text-xs"
                      >
                        {`{{${field}}}`}
                      </Button>
                    ))}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </DashboardLayout>
  );
}
