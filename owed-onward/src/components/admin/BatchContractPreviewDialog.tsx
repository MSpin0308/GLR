import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FileText, Send, Loader2, Download, ExternalLink } from "lucide-react";
import DocumentViewer from "@/components/DocumentViewer";

interface BatchContractPreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  documentUrl: string | null;
  documentName: string;
  approvedCount: number;
  totalValue: number;
  onConfirmSend: () => Promise<void>;
  sending: boolean;
}

export function BatchContractPreviewDialog({
  open,
  onOpenChange,
  documentUrl,
  documentName,
  approvedCount,
  totalValue,
  onConfirmSend,
  sending,
}: BatchContractPreviewDialogProps) {
  const getFileType = (url: string | null): 'pdf' | 'docx' | 'image' | 'unknown' => {
    if (!url) return 'unknown';
    if (url.endsWith('.pdf')) return 'pdf';
    if (url.endsWith('.docx') || url.endsWith('.doc')) return 'docx';
    if (url.match(/\.(jpg|jpeg|png|gif|webp)$/i)) return 'image';
    return 'docx'; // Default to docx for generated documents
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            Review Batch Contract
          </DialogTitle>
          <DialogDescription>
            Review the generated contract for {approvedCount} approved case{approvedCount !== 1 ? 's' : ''} 
            totaling ${totalValue.toLocaleString()} before sending to the client.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 min-h-[400px] max-h-[60vh] overflow-hidden border rounded-lg bg-muted/30">
          {documentUrl ? (
            <DocumentViewer
              fileUrl={documentUrl}
              fileName={documentName}
              fileType={getFileType(documentUrl)}
            />
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin mr-2" />
              Loading document preview...
            </div>
          )}
        </div>

        <div className="flex items-center justify-between pt-2">
          <div className="flex gap-2">
            {documentUrl && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.open(documentUrl, '_blank')}
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Open in New Tab
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  asChild
                >
                  <a href={documentUrl} download={documentName}>
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </a>
                </Button>
              </>
            )}
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={sending}
          >
            Cancel
          </Button>
          <Button
            onClick={onConfirmSend}
            disabled={sending || !documentUrl}
            className="bg-green-600 hover:bg-green-700"
          >
            {sending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Send className="h-4 w-4 mr-2" />
                Approve & Send to Client
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
