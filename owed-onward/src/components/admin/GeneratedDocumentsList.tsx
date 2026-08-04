import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Download, Eye, FileText, Loader2, Send, Trash2 } from "lucide-react";
import { DocumentPreviewDialog } from "./DocumentPreviewDialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface GeneratedDocumentsListProps {
  caseId: string;
  refreshTrigger?: number;
}

export function GeneratedDocumentsList({ caseId, refreshTrigger }: GeneratedDocumentsListProps) {
  const [documents, setDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewDocId, setPreviewDocId] = useState<string | null>(null);

  useEffect(() => {
    fetchDocuments();
  }, [caseId, refreshTrigger]);

  const fetchDocuments = async () => {
    try {
      const { data, error } = await supabase
        .from('documents')
        .select(`
          *,
          template:document_templates(name, requires_notary)
        `)
        .eq('case_id', caseId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setDocuments(data || []);
    } catch (error: any) {
      console.error('Error fetching documents:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (doc: any) => {
    try {
      const { data: urlData, error } = await supabase.storage
        .from('documents')
        .createSignedUrl(doc.file_path, 3600);

      if (error) throw error;
      window.open(urlData.signedUrl, '_blank');
    } catch (error: any) {
      console.error('Error downloading:', error);
      toast.error("Failed to download document");
    }
  };

  const handleDelete = async (docId: string) => {
    if (!confirm("Are you sure you want to delete this document?")) return;
    
    try {
      const { error } = await supabase
        .from('documents')
        .delete()
        .eq('id', docId);

      if (error) throw error;
      toast.success("Document deleted");
      fetchDocuments();
    } catch (error: any) {
      console.error('Error deleting:', error);
      toast.error("Failed to delete document");
    }
  };

  const getStatusBadge = (doc: any) => {
    if (doc.signed_at) {
      return <Badge className="bg-green-500">Signed</Badge>;
    }
    if (doc.requires_notary && doc.notary_status !== 'completed') {
      return <Badge variant="secondary">Needs Notary</Badge>;
    }
    if (doc.requires_signature && !doc.signed_at) {
      return <Badge variant="outline">Needs Signature</Badge>;
    }
    return <Badge variant="default">Ready</Badge>;
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8 flex justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  if (documents.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p>No documents generated yet</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Generated Documents ({documents.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Document</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {documents.map((doc) => (
                <TableRow key={doc.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium truncate max-w-[200px]">
                        {doc.template?.name || doc.file_name}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="capitalize">
                    {doc.document_type?.replace(/_/g, ' ')}
                  </TableCell>
                  <TableCell>
                    {new Date(doc.created_at).toLocaleDateString()}
                  </TableCell>
                  <TableCell>{getStatusBadge(doc)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button 
                        size="sm" 
                        variant="ghost"
                        onClick={() => setPreviewDocId(doc.id)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button 
                        size="sm" 
                        variant="ghost"
                        onClick={() => handleDownload(doc)}
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                      <Button 
                        size="sm" 
                        variant="ghost"
                        className="text-destructive hover:text-destructive"
                        onClick={() => handleDelete(doc.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <DocumentPreviewDialog
        open={!!previewDocId}
        onOpenChange={(open) => !open && setPreviewDocId(null)}
        documentId={previewDocId || ''}
        onSend={fetchDocuments}
      />
    </>
  );
}
