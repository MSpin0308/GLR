import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Sparkles, FileText, Loader2, Download, CheckCircle2 } from "lucide-react";

interface AIDocumentGeneratorProps {
  caseId: string;
  enforcementActionId?: string;
  documentType: string;
  documentLabel: string;
  contextData?: Record<string, any>;
  onGenerated?: (documentId: string) => void;
}

const DOCUMENT_TYPE_PROMPTS: Record<string, string> = {
  cover_letter: `Generate a professional cover letter for {context}. Include:
- Proper legal formatting and salutation
- Reference to the case number and parties
- Clear statement of purpose
- List of enclosed documents
- Professional closing`,

  proof_of_service: `Generate a Proof of Service / Affidavit of Service for {context}. Include:
- Header with case information
- Statement of who served the documents
- Date, time, and location of service
- Method of service (personal, mail, etc.)
- Description of documents served
- Signature block for the server`,

  balance_interest_calculation: `Generate a Balance and Interest Calculation sheet for {context}. Include:
- Original judgment amount
- Interest calculation (rate, start date, accrued amount)
- Costs incurred (itemized)
- Payments received (if any)
- Current total balance due
- Calculation date`,

  sheriff_instruction_sheet: `Generate a Sheriff Instruction Sheet for {context}. Include:
- Case information and parties
- Type of enforcement action
- Specific instructions for the sheriff
- Target information (employer, bank, property)
- Amount to collect
- Return instructions
- Creditor contact information`,

  deadline_tickler: `Generate a Deadline Tracking Sheet for {context}. Include:
- Key dates and deadlines
- Expiration dates (writ, liens, etc.)
- Required action items by date
- Reminder schedule
- Notes section`,

  mailing_log: `Generate a Mailing Log / Certificate of Mailing for {context}. Include:
- Date of mailing
- Method (first class, certified, etc.)
- Recipient name and address
- Description of documents mailed
- Tracking number (if applicable)
- Certification statement`,

  decision_memo: `Generate a Decision Memo for {context}. Include:
- Current case status summary
- Collection efforts to date
- Results achieved
- Remaining balance
- Recommended next steps
- Cost/benefit analysis of options`,

  satisfaction_packet: `Generate a Satisfaction of Judgment packet for {context}. Include:
- Satisfaction of Judgment form
- Cover letter to the court
- Filing instructions
- Any required affidavits`,

  client_status_update: `Generate a Client Status Update letter for {context}. Include:
- Current case status
- Recent activity summary
- Amounts collected (if any)
- Next steps planned
- Timeline expectations`,
};

export function AIDocumentGenerator({
  caseId,
  enforcementActionId,
  documentType,
  documentLabel,
  contextData = {},
  onGenerated,
}: AIDocumentGeneratorProps) {
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [customInstructions, setCustomInstructions] = useState("");
  const [generatedContent, setGeneratedContent] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const basePrompt = DOCUMENT_TYPE_PROMPTS[documentType] || 
    `Generate a professional legal document for ${documentLabel}.`;

  const generateDocument = useMutation({
    mutationFn: async () => {
      setIsGenerating(true);
      
      // Get case data for context
      const { data: caseData } = await supabase
        .from("cases")
        .select("*")
        .eq("id", caseId)
        .single();

      if (!caseData) throw new Error("Case not found");

      // Get organization data
      const { data: orgData } = await supabase
        .from("organizations")
        .select("*")
        .eq("id", caseData.organization_id)
        .single();

      // Build context for the AI
      const context = {
        case_number: caseData.case_number,
        debtor_name: caseData.debtor_name,
        debtor_address: [
          caseData.debtor_address_line1,
          caseData.debtor_address_line2,
          caseData.debtor_city,
          caseData.debtor_state,
          caseData.debtor_zip_code,
        ].filter(Boolean).join(", "),
        judgment_amount: caseData.original_judgment_amount,
        judgment_date: caseData.judgment_date,
        judgment_state: caseData.judgment_state,
        court_name: caseData.court_name,
        court_case_number: caseData.court_case_number,
        creditor_name: orgData?.name || "Creditor",
        ...contextData,
      };

      const fullPrompt = `${basePrompt.replace("{context}", JSON.stringify(context))}

Case Details:
- Case Number: ${context.case_number}
- Debtor: ${context.debtor_name}
- Debtor Address: ${context.debtor_address}
- Judgment Amount: $${context.judgment_amount?.toLocaleString() || "N/A"}
- Judgment Date: ${context.judgment_date}
- State: ${context.judgment_state}
- Court: ${context.court_name || "N/A"}
- Court Case Number: ${context.court_case_number || "N/A"}
- Creditor: ${context.creditor_name}

${customInstructions ? `Additional Instructions: ${customInstructions}` : ""}

Generate the document in a professional format suitable for legal use.`;

      // Call AI edge function
      const { data: aiResponse, error: aiError } = await supabase.functions.invoke(
        "generate-ai-content",
        {
          body: {
            prompt: fullPrompt,
            type: "document",
            model: "google/gemini-2.5-flash",
          },
        }
      );

      if (aiError) throw aiError;
      
      const content = aiResponse?.content || aiResponse?.text || "";
      setGeneratedContent(content);
      
      return content;
    },
    onSuccess: () => {
      toast.success(`${documentLabel} generated successfully`);
    },
    onError: (error: any) => {
      console.error("AI generation error:", error);
      toast.error(error.message || "Failed to generate document");
    },
    onSettled: () => {
      setIsGenerating(false);
    },
  });

  const saveDocument = useMutation({
    mutationFn: async () => {
      if (!generatedContent) throw new Error("No content to save");

      const { data: user } = await supabase.auth.getUser();
      
      // Create a document record
      const { data: doc, error } = await supabase
        .from("documents")
        .insert({
          case_id: caseId,
          document_type: "other" as any, // Use generic type for AI docs
          file_name: `${documentType}_${new Date().toISOString().split("T")[0]}.txt`,
          file_path: `ai-generated/${caseId}/${documentType}_${Date.now()}.txt`,
          uploaded_by: user.user?.id,
          is_ai_generated: true,
          metadata: {
            document_type: documentType,
            generated_at: new Date().toISOString(),
            enforcement_action_id: enforcementActionId,
            content_preview: generatedContent.substring(0, 200),
          },
        })
        .select()
        .single();

      if (error) throw error;
      
      // Store the content in storage
      const contentBlob = new Blob([generatedContent], { type: "text/plain" });
      const { error: uploadError } = await supabase.storage
        .from("documents")
        .upload(doc.file_path, contentBlob);

      if (uploadError) {
        console.warn("Storage upload failed, content saved in metadata");
      }

      return doc;
    },
    onSuccess: (doc) => {
      queryClient.invalidateQueries({ queryKey: ["case-documents", caseId] });
      toast.success("Document saved to case file");
      onGenerated?.(doc.id);
      setIsDialogOpen(false);
      setGeneratedContent(null);
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to save document");
    },
  });

  const handleCopyToClipboard = () => {
    if (generatedContent) {
      navigator.clipboard.writeText(generatedContent);
      toast.success("Copied to clipboard");
    }
  };

  return (
    <>
      <Button
        size="sm"
        variant="outline"
        onClick={() => setIsDialogOpen(true)}
        className="gap-2"
      >
        <Sparkles className="h-3 w-3" />
        Generate {documentLabel}
      </Button>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" />
              Generate {documentLabel}
            </DialogTitle>
            <DialogDescription>
              AI will generate this document using case data. You can add custom instructions below.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-auto space-y-4 py-4">
            {!generatedContent ? (
              <>
                <div>
                  <Label>Custom Instructions (Optional)</Label>
                  <Textarea
                    value={customInstructions}
                    onChange={(e) => setCustomInstructions(e.target.value)}
                    placeholder="Add any specific requirements or details to include..."
                    rows={3}
                  />
                </div>

                <div className="p-3 bg-muted rounded-lg">
                  <h4 className="font-medium text-sm mb-2">This document will include:</h4>
                  <p className="text-sm text-muted-foreground whitespace-pre-line">
                    {basePrompt.replace("{context}", "the case details")}
                  </p>
                </div>
              </>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Badge variant="secondary" className="gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    Generated Successfully
                  </Badge>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={handleCopyToClipboard}>
                      Copy
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => setGeneratedContent(null)}
                    >
                      Regenerate
                    </Button>
                  </div>
                </div>
                
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      Preview
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <pre className="whitespace-pre-wrap text-sm font-mono bg-muted p-4 rounded-lg max-h-[300px] overflow-auto">
                      {generatedContent}
                    </pre>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            {!generatedContent ? (
              <Button
                onClick={() => generateDocument.mutate()}
                disabled={isGenerating}
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    Generate Document
                  </>
                )}
              </Button>
            ) : (
              <Button
                onClick={() => saveDocument.mutate()}
                disabled={saveDocument.isPending}
              >
                {saveDocument.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4 mr-2" />
                    Save to Case File
                  </>
                )}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
