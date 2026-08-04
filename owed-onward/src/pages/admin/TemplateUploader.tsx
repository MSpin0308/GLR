import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, AlertCircle, CheckCircle2, Upload } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function TemplateUploader() {
  const navigate = useNavigate();
  const [processing, setProcessing] = useState(false);
  const [results, setResults] = useState<{ name: string; status: string; error?: string }[]>([]);
  
  // File inputs for each template
  const [installmentFile, setInstallmentFile] = useState<File | null>(null);
  const [outrightFile, setOutrightFile] = useState<File | null>(null);
  const [amendmentInstallmentFile, setAmendmentInstallmentFile] = useState<File | null>(null);
  const [amendmentOutrightFile, setAmendmentOutrightFile] = useState<File | null>(null);

  const templatesToUpload = [
    { 
      name: 'Multi-Judgment Purchase & Assignment (Installment)', 
      path: 'templates/contract/multi_installment.docx',
      file: installmentFile
    },
    { 
      name: 'Multi-Judgment Purchase Agreement (Outright)', 
      path: 'templates/contract/multi_outright.docx',
      file: outrightFile
    },
    { 
      name: 'Amendment to Multi-Judgment Purchase & Assignment', 
      path: 'templates/contract/amendment_installment.docx',
      file: amendmentInstallmentFile
    },
    { 
      name: 'Amendment to Multi-Judgment Purchase Agreement', 
      path: 'templates/contract/amendment_outright.docx',
      file: amendmentOutrightFile
    }
  ];

  const uploadTemplates = async () => {
    setProcessing(true);
    setResults([]);
    const newResults: typeof results = [];

    for (const template of templatesToUpload) {
      try {
        if (!template.file) {
          newResults.push({ 
            name: template.name, 
            status: '⚠️ Skipped - no file selected' 
          });
          continue;
        }

        console.log(`Uploading: ${template.name}`);
        
        // Upload file to storage
        const { error: uploadError } = await supabase.storage
          .from('document-templates')
          .upload(template.path, template.file, {
            cacheControl: '3600',
            upsert: true
          });

        if (uploadError) {
          throw new Error(`Failed to upload: ${uploadError.message}`);
        }

        newResults.push({ name: template.name, status: '✅ Uploaded successfully' });
        console.log(`✅ Uploaded: ${template.name}`);

      } catch (error: any) {
        console.error(`Error uploading ${template.name}:`, error);
        newResults.push({ 
          name: template.name, 
          status: '❌ Failed', 
          error: error.message 
        });
      }
    }

    setResults(newResults);
    setProcessing(false);
    
    const successCount = newResults.filter(r => r.status.includes('✅')).length;
    
    if (successCount > 0) {
      toast.success(`Uploaded ${successCount} template(s) successfully!`);
    }
  };

  const allFilesSelected = installmentFile && outrightFile && amendmentInstallmentFile && amendmentOutrightFile;

  return (
    <DashboardLayout userRole="admin">
      <Card>
        <CardHeader>
          <CardTitle>Upload Multi-Case Templates to Storage</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">
            One-time upload to move the 4 multi-case templates to Supabase storage
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <div className="flex gap-3">
              <AlertCircle className="h-5 w-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
              <div className="space-y-2">
                <h3 className="font-medium text-blue-900 dark:text-blue-100">Instructions:</h3>
                <ol className="text-sm text-blue-800 dark:text-blue-200 space-y-1 list-decimal list-inside">
                  <li>Select the 4 TRUEFIX template files below</li>
                  <li>Click "Upload All Templates" to upload them to storage</li>
                  <li>After successful upload, run the "Fix Backslashes" utility</li>
                </ol>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <Label htmlFor="installment-file">
                Multi-Judgment Purchase & Assignment (Installment)
              </Label>
              <Input
                id="installment-file"
                type="file"
                accept=".doc,.docx"
                onChange={(e) => setInstallmentFile(e.target.files?.[0] || null)}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="outright-file">
                Multi-Judgment Purchase Agreement (Outright)
              </Label>
              <Input
                id="outright-file"
                type="file"
                accept=".doc,.docx"
                onChange={(e) => setOutrightFile(e.target.files?.[0] || null)}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="amendment-installment-file">
                Amendment to Multi-Judgment Purchase & Assignment
              </Label>
              <Input
                id="amendment-installment-file"
                type="file"
                accept=".doc,.docx"
                onChange={(e) => setAmendmentInstallmentFile(e.target.files?.[0] || null)}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="amendment-outright-file">
                Amendment to Multi-Judgment Purchase Agreement
              </Label>
              <Input
                id="amendment-outright-file"
                type="file"
                accept=".doc,.docx"
                onChange={(e) => setAmendmentOutrightFile(e.target.files?.[0] || null)}
                className="mt-1"
              />
            </div>
          </div>

          {results.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-medium">Results:</h3>
              <div className="space-y-2">
                {results.map((result, i) => (
                  <div 
                    key={i} 
                    className={`p-3 rounded-lg border ${
                      result.status.includes('✅') 
                        ? 'bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800' 
                        : result.status.includes('⚠️')
                        ? 'bg-amber-50 dark:bg-amber-950 border-amber-200 dark:border-amber-800'
                        : 'bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {result.status.includes('✅') ? (
                        <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                      ) : result.status.includes('⚠️') ? (
                        <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                      )}
                      <div className="flex-1">
                        <p className="text-sm font-medium">{result.name}</p>
                        <p className="text-xs text-muted-foreground mt-1">{result.status}</p>
                        {result.error && (
                          <p className="text-xs text-red-600 dark:text-red-400 mt-1">{result.error}</p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {results.filter(r => r.status.includes('✅')).length === 4 && (
                <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg p-4">
                  <div className="flex gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-medium text-green-900 dark:text-green-100">Upload Complete!</h3>
                      <p className="text-sm text-green-800 dark:text-green-200 mt-1">
                        All templates uploaded successfully. Now run the "Fix Backslashes" utility.
                      </p>
                      <Button 
                        variant="outline" 
                        className="mt-3"
                        onClick={() => navigate("/admin/templates/fix-backslashes")}
                      >
                        Go to Fix Backslashes
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          <Button 
            onClick={uploadTemplates} 
            disabled={processing || !allFilesSelected}
            size="lg"
            className="w-full"
          >
            {processing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Uploading Templates...
              </>
            ) : (
              <>
                <Upload className="mr-2 h-4 w-4" />
                Upload All Templates
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
