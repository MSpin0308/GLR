import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import JSZip from "jszip";

export default function TemplateBackslashFixer() {
  const navigate = useNavigate();
  const [processing, setProcessing] = useState(false);
  const [results, setResults] = useState<{ name: string; status: string; error?: string }[]>([]);

  const templatesToFix = [
    { name: 'Multi-Judgment Purchase & Assignment (Installment)', path: 'templates/contract/multi_installment.docx' },
    { name: 'Multi-Judgment Purchase Agreement (Outright)', path: 'templates/contract/multi_outright.docx' },
    { name: 'Amendment to Multi-Judgment Purchase & Assignment', path: 'templates/contract/amendment_installment.docx' },
    { name: 'Amendment to Multi-Judgment Purchase Agreement', path: 'templates/contract/amendment_outright.docx' }
  ];

  const fixBackslashes = async () => {
    setProcessing(true);
    setResults([]);
    const newResults: typeof results = [];

    for (const template of templatesToFix) {
      try {
        console.log(`Processing: ${template.name}`);
        
        // Step 1: Download the template from storage
        const { data: downloadData, error: downloadError } = await supabase.storage
          .from('document-templates')
          .download(template.path);

        if (downloadError || !downloadData) {
          throw new Error(`Failed to download: ${downloadError?.message}`);
        }

        // Step 2: Unzip the .docx file
        const zip = await JSZip.loadAsync(downloadData);
        
        // Step 3: Get the document.xml file (where merge fields live)
        const docXml = await zip.file('word/document.xml')?.async('string');
        if (!docXml) {
          throw new Error('Could not find document.xml in template');
        }

        // Step 4: Replace all backslash-escaped underscores
        const fixedXml = docXml.replace(/\\_/g, '_');
        
        // Check if any changes were made
        const changesMade = fixedXml !== docXml;
        
        if (!changesMade) {
          newResults.push({ name: template.name, status: 'No backslashes found - already clean' });
          continue;
        }

        // Step 5: Update the XML in the zip
        zip.file('word/document.xml', fixedXml);
        
        // Step 6: Generate the new .docx file
        const fixedDocx = await zip.generateAsync({ type: 'blob' });
        
        // Step 7: Upload the fixed file back to storage (overwrite)
        const { error: uploadError } = await supabase.storage
          .from('document-templates')
          .update(template.path, fixedDocx, {
            cacheControl: '0',
            upsert: true
          });

        if (uploadError) {
          throw new Error(`Failed to upload fixed file: ${uploadError.message}`);
        }

        newResults.push({ name: template.name, status: '✅ Fixed successfully' });
        console.log(`✅ Fixed: ${template.name}`);

      } catch (error: any) {
        console.error(`Error fixing ${template.name}:`, error);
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
    const alreadyCleanCount = newResults.filter(r => r.status.includes('already clean')).length;
    
    if (successCount > 0) {
      toast.success(`Fixed ${successCount} template(s) successfully!`);
    }
    if (alreadyCleanCount > 0) {
      toast.info(`${alreadyCleanCount} template(s) were already clean`);
    }
  };

  return (
    <DashboardLayout userRole="admin">
      <Card>
        <CardHeader>
          <CardTitle>Template Backslash Fixer</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">
            One-time utility to remove escaped underscores from multi-case template merge fields
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
            <div className="flex gap-3">
              <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
              <div className="space-y-2">
                <h3 className="font-medium text-amber-900 dark:text-amber-100">What this does:</h3>
                <ul className="text-sm text-amber-800 dark:text-amber-200 space-y-1 list-disc list-inside">
                  <li>Downloads the 4 multi-case contract templates from storage</li>
                  <li>Removes all backslashes from merge fields (e.g., <code>{'{{case\\_number}}'}</code> → <code>{'{{case_number}}'}</code>)</li>
                  <li>Uploads the fixed templates back to storage</li>
                  <li>This is a <strong>one-time fix</strong> - you only need to run it once</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-medium">Templates to fix:</h3>
            <ul className="space-y-2">
              {templatesToFix.map((t, i) => (
                <li key={i} className="text-sm flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-muted-foreground" />
                  {t.name}
                </li>
              ))}
            </ul>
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
                        : result.status.includes('already clean')
                        ? 'bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800'
                        : 'bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {result.status.includes('✅') ? (
                        <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                      ) : result.status.includes('already clean') ? (
                        <CheckCircle2 className="h-4 w-4 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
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
            </div>
          )}

          <Button 
            onClick={fixBackslashes} 
            disabled={processing}
            size="lg"
            className="w-full"
          >
            {processing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Processing Templates...
              </>
            ) : (
              'Fix Template Backslashes'
            )}
          </Button>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
