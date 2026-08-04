import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Download, Loader2, X } from "lucide-react";
import DocumentViewer from "@/components/DocumentViewer";

interface DocumentViewerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  filePath: string;
  fileName: string;
  mimeType?: string;
}

function getFileType(fileName: string, mimeType?: string): 'pdf' | 'docx' | 'image' | 'unknown' {
  const extension = fileName.split('.').pop()?.toLowerCase();
  
  // Check mime type first
  if (mimeType) {
    if (mimeType === 'application/pdf') return 'pdf';
    if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') return 'docx';
    if (mimeType.startsWith('image/')) return 'image';
  }
  
  // Fall back to extension
  if (extension === 'pdf') return 'pdf';
  if (extension === 'docx') return 'docx';
  if (['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(extension || '')) return 'image';
  
  return 'unknown';
}

export function DocumentViewerDialog({ 
  open, 
  onOpenChange, 
  filePath,
  fileName,
  mimeType
}: DocumentViewerDialogProps) {
  const [loading, setLoading] = useState(true);
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && filePath) {
      fetchSignedUrl();
    } else {
      setSignedUrl(null);
      setError(null);
    }
  }, [open, filePath]);

  const fetchSignedUrl = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await supabase.storage
        .from('documents')
        .createSignedUrl(filePath, 3600);

      if (error) throw error;
      if (data?.signedUrl) {
        setSignedUrl(data.signedUrl);
      } else {
        throw new Error('No signed URL returned');
      }
    } catch (err: any) {
      console.error('Error getting signed URL:', err);
      setError('Failed to load document. You may not have permission to view this file.');
      toast.error('Failed to load document');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    try {
      const { data, error } = await supabase.storage
        .from('documents')
        .download(filePath);
      
      if (error) throw error;
      
      const url = window.URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Document downloaded');
    } catch (err: any) {
      console.error('Error downloading:', err);
      toast.error('Failed to download document');
    }
  };

  const fileType = getFileType(fileName, mimeType);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader className="flex-row items-center justify-between">
          <DialogTitle className="truncate pr-4">{fileName}</DialogTitle>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleDownload}>
              <Download className="h-4 w-4 mr-2" />
              Download
            </Button>
            <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-auto min-h-[400px]">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <p className="text-muted-foreground mb-4">{error}</p>
              <Button variant="outline" onClick={handleDownload}>
                <Download className="h-4 w-4 mr-2" />
                Try Download Instead
              </Button>
            </div>
          ) : signedUrl ? (
            <DocumentViewer
              fileUrl={signedUrl}
              fileName={fileName}
              fileType={fileType}
            />
          ) : (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              No document to display
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
