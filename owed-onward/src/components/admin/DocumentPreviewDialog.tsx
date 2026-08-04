import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Download, Eye, FileText, Loader2, Send, Printer } from "lucide-react";

interface DocumentPreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  documentId: string;
  onSend?: () => void;
}

export function DocumentPreviewDialog({ 
  open, 
  onOpenChange, 
  documentId,
  onSend 
}: DocumentPreviewDialogProps) {
  const [document, setDocument] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (open && documentId) {
      fetchDocument();
    }
  }, [open, documentId]);

  const fetchDocument = async () => {
    setLoading(true);
    try {
      const { data: doc, error } = await supabase
        .from('documents')
        .select(`
          *,
          template:document_templates(name, document_type, requires_notary)
        `)
        .eq('id', documentId)
        .single();

      if (error) throw error;
      setDocument(doc);

      // Get preview URL
      if (doc.file_path) {
        const { data: urlData, error: urlError } = await supabase.storage
          .from('documents')
          .createSignedUrl(doc.file_path, 3600);

        if (!urlError && urlData) {
          setPreviewUrl(urlData.signedUrl);
        }
      }
    } catch (error: any) {
      console.error('Error fetching document:', error);
      toast.error("Failed to load document");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (previewUrl) {
      window.open(previewUrl, '_blank');
    }
  };

  const handlePrint = () => {
    if (previewUrl) {
      const printWindow = window.open(previewUrl, '_blank');
      printWindow?.print();
    }
  };

  const handleMarkAsSent = async () => {
    setSending(true);
    try {
      // Log activity for the case that document was sent
      if (document?.case_id) {
        await supabase
          .from('case_activities')
          .insert({
            case_id: document.case_id,
            activity_type: 'DocumentSent',
            description: `Document "${document.file_name}" was sent/downloaded`,
            performed_at: new Date().toISOString()
          });
      }
      
      toast.success("Document marked as sent");
      onSend?.();
      onOpenChange(false);
    } catch (error: any) {
      console.error('Error updating document:', error);
      toast.error("Failed to update document status");
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Eye className="h-5 w-5" />
            Document Preview
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : document ? (
          <div className="flex-1 overflow-hidden flex flex-col gap-4">
            {/* Document Info */}
            <div className="bg-muted/50 p-4 rounded-lg space-y-2">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                <span className="font-medium">{document.file_name}</span>
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Type:</span>{' '}
                  <span className="capitalize">{document.document_type?.replace(/_/g, ' ')}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Generated:</span>{' '}
                  {new Date(document.generated_at || document.created_at).toLocaleDateString()}
                </div>
                {document.template?.requires_notary && (
                  <div className="col-span-2 text-amber-600 font-medium">
                    ⚠️ This document requires notarization
                  </div>
                )}
              </div>
            </div>

            {/* Preview Frame */}
            {previewUrl ? (
              <div className="flex-1 min-h-[400px] border rounded-lg overflow-hidden bg-white">
                <iframe
                  src={`https://docs.google.com/viewer?url=${encodeURIComponent(previewUrl)}&embedded=true`}
                  className="w-full h-full"
                  title="Document Preview"
                />
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center bg-muted/30 rounded-lg">
                <div className="text-center text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>Preview not available</p>
                  <p className="text-sm">Download the document to view</p>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="py-12 text-center text-muted-foreground">
            Document not found
          </div>
        )}

        <DialogFooter className="flex gap-2 sm:gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button variant="outline" onClick={handlePrint} disabled={!previewUrl}>
            <Printer className="mr-2 h-4 w-4" />
            Print
          </Button>
          <Button variant="outline" onClick={handleDownload} disabled={!previewUrl}>
            <Download className="mr-2 h-4 w-4" />
            Download
          </Button>
          <Button onClick={handleMarkAsSent} disabled={sending}>
            {sending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Send className="mr-2 h-4 w-4" />
            )}
            Mark as Sent
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
