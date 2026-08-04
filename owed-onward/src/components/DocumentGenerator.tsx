import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { FileText, Loader2, AlertCircle } from "lucide-react";
import { CostPromptDialog } from "@/components/admin/CostPromptDialog";
import { getStateConfig } from "@/lib/stateConfig";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface DocumentTemplate {
  id: string;
  name: string;
  category: string;
  document_type: string;
  description: string;
  state?: string;
}

interface DocumentGeneratorProps {
  caseId: string;
  assetId?: string;
  onGenerated?: () => void;
}

export function DocumentGenerator({ caseId, assetId, onGenerated }: DocumentGeneratorProps) {
  const [templates, setTemplates] = useState<DocumentTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [loadingTemplates, setLoadingTemplates] = useState(true);
  const [showCostPrompt, setShowCostPrompt] = useState(false);
  const [generatedDocType, setGeneratedDocType] = useState<string>("");
  const [suggestedCost, setSuggestedCost] = useState<number>(0);
  const [caseState, setCaseState] = useState<string | null>(null);

  useEffect(() => {
    fetchCaseAndTemplates();
  }, [caseId]);

  const fetchCaseAndTemplates = async () => {
    try {
      // First get the case's judgment state
      const { data: caseData, error: caseError } = await supabase
        .from('cases')
        .select('judgment_state')
        .eq('id', caseId)
        .single();
      
      if (caseError) throw caseError;
      setCaseState(caseData?.judgment_state || null);

      // Then fetch templates, filtering by state if available
      let query = supabase
        .from('document_templates')
        .select('id, name, category, document_type, description, state')
        .eq('is_active', true)
        .order('category', { ascending: true })
        .order('name', { ascending: true });
      
      // Only show templates for this state OR templates without a state (generic)
      if (caseData?.judgment_state) {
        query = query.or(`state.eq.${caseData.judgment_state},state.is.null`);
      }
      
      const { data, error } = await query;
      
      if (error) throw error;
      setTemplates(data || []);
    } catch (error: any) {
      console.error('Error fetching templates:', error);
      toast.error("Failed to load templates");
    } finally {
      setLoadingTemplates(false);
    }
  };

  const handleGenerate = async () => {
    if (!selectedTemplate) {
      toast.error("Please select a template");
      return;
    }

    setLoading(true);
    try {
      // Get case details for state-specific cost suggestions
      const { data: caseData } = await supabase
        .from('cases')
        .select('judgment_state')
        .eq('id', caseId)
        .single();

      const { data, error } = await supabase.functions.invoke('generate-document', {
        body: {
          template_id: selectedTemplate,
          case_id: caseId,
          asset_id: assetId
        }
      });

      if (error) throw error;

      // Get template info for cost suggestion
      const template = templates.find(t => t.id === selectedTemplate);
      const stateConfig = caseData ? getStateConfig(caseData.judgment_state) : null;
      
      let suggestedAmount = 0;
      if (stateConfig && template) {
        // Suggest costs based on document type
        if (template.document_type.toLowerCase().includes('garnishment')) {
          suggestedAmount = stateConfig.filingFeesDetailed?.writOfGarnishment || 0;
        } else if (template.document_type.toLowerCase().includes('levy')) {
          suggestedAmount = stateConfig.filingFeesDetailed?.bankLevy || 0;
        } else if (template.document_type.toLowerCase().includes('abstract')) {
          suggestedAmount = stateConfig.filingFeesDetailed?.abstract || 0;
        }
      }

      toast.success("Document generated successfully!");
      
      // Show cost prompt dialog
      setGeneratedDocType(template?.document_type || "Court Filing");
      setSuggestedCost(suggestedAmount);
      setShowCostPrompt(true);
      
      setSelectedTemplate("");
      onGenerated?.();
    } catch (error: any) {
      console.error('Generation error:', error);
      toast.error(error.message || "Failed to generate document");
    } finally {
      setLoading(false);
    }
  };

  const handleViewTemplate = async (templateId: string) => {
    try {
      const { data: template, error } = await supabase
        .from('document_templates')
        .select('template_file_path, name')
        .eq('id', templateId)
        .single();

      if (error) throw error;

      const { data: urlData, error: urlError } = await supabase.storage
        .from('document-templates')
        .createSignedUrl(template.template_file_path, 3600);

      if (urlError) throw urlError;

      window.open(urlData.signedUrl, '_blank');
    } catch (error: any) {
      console.error('Error viewing template:', error);
      toast.error("Failed to view template");
    }
  };

  const groupedTemplates = templates.reduce((acc, template) => {
    if (!acc[template.category]) {
      acc[template.category] = [];
    }
    acc[template.category].push(template);
    return acc;
  }, {} as Record<string, DocumentTemplate[]>);

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Generate Document
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {caseState && (
            <Alert className="bg-blue-50 border-blue-200">
              <AlertCircle className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-700">
                Showing templates for <strong>{caseState}</strong> only
              </AlertDescription>
            </Alert>
          )}
          {loadingTemplates ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <>
              <div>
                <Label htmlFor="template-select">Select Template</Label>
                <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                  <SelectTrigger id="template-select">
                    <SelectValue placeholder="Choose a template..." />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(groupedTemplates).map(([category, categoryTemplates]) => (
                      <div key={category}>
                        <div className="px-2 py-1.5 text-sm font-semibold text-muted-foreground capitalize">
                          {category}
                        </div>
                        {categoryTemplates.map((template) => (
                          <SelectItem key={template.id} value={template.id}>
                            {template.name}
                          </SelectItem>
                        ))}
                      </div>
                    ))}
                  </SelectContent>
                </Select>
                {selectedTemplate && (
                  <p className="text-xs text-muted-foreground mt-1">
                    {templates.find(t => t.id === selectedTemplate)?.description}
                  </p>
                )}
              </div>

              <Button 
                onClick={handleGenerate} 
                disabled={loading || !selectedTemplate} 
                className="w-full"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <FileText className="mr-2 h-4 w-4" />
                    Generate Document
                  </>
                )}
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      <CostPromptDialog
        open={showCostPrompt}
        onOpenChange={setShowCostPrompt}
        caseId={caseId}
        documentType={generatedDocType}
        suggestedAmount={suggestedCost}
        onCostRecorded={() => {
          toast.success("Cost recorded");
          onGenerated?.();
        }}
      />
    </>
  );
}
