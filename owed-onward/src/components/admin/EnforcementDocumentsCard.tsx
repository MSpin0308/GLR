import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FileText, Download, Eye, Upload, Loader2, CheckCircle, AlertTriangle, Clock } from "lucide-react";
import { toast } from "sonner";

const BRIDGE_URL = (import.meta as any).env?.VITE_AGENT_BRIDGE_URL || window.location.origin;

interface EnforcementDocumentsCardProps {
  caseId: string;
}

const statusColors: Record<string, string> = {
  draft: "bg-amber-100 text-amber-700",
  verified: "bg-green-100 text-green-700",
  filed: "bg-blue-100 text-blue-700",
  received: "bg-purple-100 text-purple-700",
  fetch_failed: "bg-red-100 text-red-700",
};

const statusIcons: Record<string, React.ElementType> = {
  draft: Clock,
  verified: CheckCircle,
  filed: FileText,
  received: Download,
  fetch_failed: AlertTriangle,
};

export function EnforcementDocumentsCard({ caseId }: EnforcementDocumentsCardProps) {
  const [docs, setDocs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewDoc, setPreviewDoc] = useState<any>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadTitle, setUploadTitle] = useState("Court Response");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchDocs = async () => {
    try {
      const res = await fetch(`${BRIDGE_URL}/api/glrs/docs/case/${caseId}`);
      if (res.ok) {
        const data = await res.json();
        setDocs(data.documents || []);
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchDocs(); }, [caseId]);

  const handleUpload = async () => {
    const file = fileInputRef.current?.files?.[0];
    if (!file) { toast.error("Select a file"); return; }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("title", uploadTitle);
      formData.append("method_id", "");
      formData.append("step_num", "0");
      formData.append("notes", "");

      const res = await fetch(`${BRIDGE_URL}/api/glrs/docs/upload-court-response/${caseId}`, {
        method: "POST", body: formData,
      });
      if (res.ok) {
        toast.success("Court response uploaded");
        setUploadOpen(false);
        setUploadTitle("Court Response");
        fetchDocs();
      } else { toast.error("Upload failed"); }
    } catch (e) { toast.error("Upload failed"); }
    finally { setUploading(false); }
  };

  if (loading) return null;
  if (docs.length === 0 && !loading) return null;

  return (
    <>
      <Card data-testid="enforcement-documents-card">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                Enforcement Documents
              </CardTitle>
              <CardDescription className="text-xs">{docs.length} document(s) generated from enforcement workflows</CardDescription>
            </div>
            <Button size="sm" variant="outline" onClick={() => setUploadOpen(true)}>
              <Upload className="h-3 w-3 mr-1" /> Upload Court Response
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          {docs.map((doc, idx) => {
            const Icon = statusIcons[doc.status] || FileText;
            return (
              <div key={idx} className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/30 transition-colors">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <Icon className="h-4 w-4 text-muted-foreground shrink-0" />
                  <div className="min-w-0">
                    <p className="font-medium text-sm truncate">{doc.title}</p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="capitalize">{doc.doc_type?.replace(/_/g, " ")}</span>
                      {doc.method_id && <><span>·</span><span className="capitalize">{doc.method_id.replace(/_/g, " ")}</span></>}
                      {doc.created_at && <><span>·</span><span>{new Date(doc.created_at).toLocaleDateString()}</span></>}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge className={`text-[10px] ${statusColors[doc.status] || "bg-gray-100"}`}>{doc.status}</Badge>
                  {doc.content && (
                    <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => setPreviewDoc(doc)}>
                      <Eye className="h-3 w-3" />
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Document Preview */}
      {previewDoc && (
        <Dialog open={!!previewDoc} onOpenChange={() => setPreviewDoc(null)}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{previewDoc.title}</DialogTitle>
            </DialogHeader>
            <div className="bg-white border rounded p-4 max-h-96 overflow-y-auto text-xs font-mono whitespace-pre-wrap leading-relaxed">
              {previewDoc.content}
            </div>
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setPreviewDoc(null)}>Close</Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Upload Court Response Dialog */}
      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Upload className="h-5 w-5" /> Upload Court Response</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div>
              <Label>Document Title</Label>
              <Input value={uploadTitle} onChange={e => setUploadTitle(e.target.value)} placeholder="e.g., Signed Order to Appear" />
            </div>
            <div>
              <Label>File</Label>
              <input ref={fileInputRef} type="file" accept=".pdf,.doc,.docx,.jpg,.png" className="block w-full text-sm border rounded p-2 mt-1" />
            </div>
            <Button className="w-full" onClick={handleUpload} disabled={uploading}>
              {uploading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Upload className="h-4 w-4 mr-2" />}
              Upload
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
