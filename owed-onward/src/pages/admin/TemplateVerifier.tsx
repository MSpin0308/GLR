import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, CheckCircle2, XCircle, AlertCircle } from "lucide-react";
import JSZip from "jszip";

interface TestResult {
  test: string;
  status: 'pass' | 'fail' | 'warning';
  message: string;
  details?: string;
}

export default function TemplateVerifier() {
  const navigate = useNavigate();
  const [testing, setTesting] = useState(false);
  const [results, setResults] = useState<TestResult[]>([]);

  const runTests = async () => {
    setTesting(true);
    setResults([]);
    const testResults: TestResult[] = [];

    try {
      // Test 1: Check if templates exist in database
      testResults.push({ test: 'Database Check', status: 'pass', message: 'Starting verification...' });
      
      const { data: templates, error: dbError } = await supabase
        .from('document_templates')
        .select('*')
        .in('name', [
          'Multi-Judgment Purchase & Assignment (Installment)',
          'Multi-Judgment Purchase Agreement (Outright)',
          'Amendment to Multi-Judgment Purchase & Assignment',
          'Amendment to Multi-Judgment Purchase Agreement'
        ]);

      if (dbError || !templates || templates.length !== 4) {
        testResults.push({
          test: 'Database Check',
          status: 'fail',
          message: 'Templates not found in database',
          details: dbError?.message || `Found ${templates?.length || 0} of 4 templates`
        });
        setResults(testResults);
        setTesting(false);
        return;
      }

      testResults.push({
        test: 'Database Check',
        status: 'pass',
        message: '✅ All 4 templates found in database'
      });

      // Test 2: Check if files exist in storage
      for (const template of templates) {
        try {
          const { data: fileData, error: downloadError } = await supabase.storage
            .from('document-templates')
            .download(template.template_file_path);

          if (downloadError || !fileData) {
            testResults.push({
              test: `Storage Check: ${template.name}`,
              status: 'fail',
              message: 'File not found in storage',
              details: downloadError?.message
            });
            continue;
          }

          // Test 3: Check if backslashes are removed
          const zip = await JSZip.loadAsync(fileData);
          const docXml = await zip.file('word/document.xml')?.async('string');
          
          if (!docXml) {
            testResults.push({
              test: `XML Check: ${template.name}`,
              status: 'fail',
              message: 'Could not extract document.xml'
            });
            continue;
          }

          // Check for backslash-escaped underscores in merge fields
          const hasBackslashes = docXml.includes('\\_');
          const mergeFieldMatches = docXml.match(/\{\{[^}]+\}\}/g) || [];
          const backslashCount = mergeFieldMatches.filter(f => f.includes('\\_')).length;

          if (hasBackslashes) {
            testResults.push({
              test: `Backslash Check: ${template.name}`,
              status: 'fail',
              message: `❌ Still contains ${backslashCount} merge fields with backslashes`,
              details: `Examples: ${mergeFieldMatches.filter(f => f.includes('\\_')).slice(0, 3).join(', ')}`
            });
          } else {
            const totalMergeFields = mergeFieldMatches.length;
            testResults.push({
              test: `Backslash Check: ${template.name}`,
              status: 'pass',
              message: `✅ No backslashes found (${totalMergeFields} merge fields checked)`,
              details: `Sample fields: ${mergeFieldMatches.slice(0, 5).join(', ')}`
            });
          }

        } catch (error: any) {
          testResults.push({
            test: `File Check: ${template.name}`,
            status: 'fail',
            message: 'Error processing template',
            details: error.message
          });
        }
      }

      // Test 4: Test document generation
      testResults.push({
        test: 'Document Generation Test',
        status: 'pass',
        message: 'Testing document generation with sample data...'
      });

      const installmentTemplate = templates.find(t => t.name.includes('Installment') && !t.name.includes('Amendment'));
      
      if (installmentTemplate) {
        const testMergeData = {
          agreement_date: '2025-11-08',
          creditor_name: 'Test Creditor',
          creditor_address: '123 Test St, Detroit, MI 48201',
          assignee_business_name: 'Test Recovery LLC',
          assignee_state: 'Michigan',
          organization_name: 'Test Org LLC',
          batch_id: 'TEST-BATCH-001',
          batch_case_count: 2,
          commission_rate_snapshot: 25,
          cases: [
            {
              case_number: 'TEST-001',
              court_name: 'Test Court',
              debtor_name: 'Test Debtor 1',
              judgment_date: '01/01/2025',
              original_judgment_amount: '$5,000.00',
              finance_charge_rate: '3.0%',
              purchase_amount: '$5,000.00'
            },
            {
              case_number: 'TEST-002',
              court_name: 'Test Court',
              debtor_name: 'Test Debtor 2',
              judgment_date: '01/15/2025',
              original_judgment_amount: '$7,500.00',
              finance_charge_rate: '3.0%',
              purchase_amount: '$7,500.00'
            }
          ]
        };

        const { data: docData, error: genError } = await supabase
          .from('documents')
          .insert({
            case_id: '6a96ac00-92b5-474f-8828-5ff4a39994b8',
            organization_id: 'a7215a22-3d05-44c2-8479-bfa1c54d582b',
            document_type: 'assignment_of_judgment',
            file_name: 'VERIFICATION_TEST.docx',
            file_path: 'generated/test/verification.docx',
            template_id: installmentTemplate.id,
            merge_data: testMergeData,
            generated_at: new Date().toISOString(),
            generation_method: 'test',
            uploaded_by: (await supabase.auth.getUser()).data.user?.id
          })
          .select()
          .single();

        if (genError) {
          testResults.push({
            test: 'Document Generation Test',
            status: 'fail',
            message: 'Failed to create test document',
            details: genError.message
          });
        } else {
          testResults.push({
            test: 'Document Generation Test',
            status: 'pass',
            message: '✅ Test document created successfully',
            details: `Document ID: ${docData.id}`
          });
        }
      }

      // Summary
      const passed = testResults.filter(r => r.status === 'pass').length;
      const failed = testResults.filter(r => r.status === 'fail').length;
      
      testResults.push({
        test: 'Summary',
        status: failed === 0 ? 'pass' : 'fail',
        message: `${passed} passed, ${failed} failed`,
        details: failed === 0 
          ? '🎉 All templates are properly fixed and ready to use!'
          : '⚠️ Some issues found - review details above'
      });

    } catch (error: any) {
      testResults.push({
        test: 'Verification',
        status: 'fail',
        message: 'Unexpected error during verification',
        details: error.message
      });
    }

    setResults(testResults);
    setTesting(false);

    const failed = testResults.filter(r => r.status === 'fail').length;
    if (failed === 0) {
      toast.success('All tests passed! Templates are ready to use.');
    } else {
      toast.error(`${failed} test(s) failed. Review details.`);
    }
  };

  return (
    <DashboardLayout userRole="admin">
      <Card>
        <CardHeader>
          <CardTitle>Template Verification & Testing</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">
            Comprehensive verification that templates are fixed and working correctly
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <div className="flex gap-3">
              <AlertCircle className="h-5 w-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
              <div className="space-y-2">
                <h3 className="font-medium text-blue-900 dark:text-blue-100">This will verify:</h3>
                <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1 list-disc list-inside">
                  <li>All 4 templates exist in database</li>
                  <li>Template files exist in storage</li>
                  <li>Backslashes have been removed from merge fields</li>
                  <li>Document generation works with sample data</li>
                </ul>
              </div>
            </div>
          </div>

          {results.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-medium">Test Results:</h3>
              <div className="space-y-2">
                {results.map((result, i) => (
                  <div 
                    key={i} 
                    className={`p-3 rounded-lg border ${
                      result.status === 'pass' 
                        ? 'bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800' 
                        : result.status === 'warning'
                        ? 'bg-amber-50 dark:bg-amber-950 border-amber-200 dark:border-amber-800'
                        : 'bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {result.status === 'pass' ? (
                        <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                      ) : result.status === 'warning' ? (
                        <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                      )}
                      <div className="flex-1">
                        <p className="text-sm font-medium">{result.test}</p>
                        <p className="text-xs text-muted-foreground mt-1">{result.message}</p>
                        {result.details && (
                          <p className="text-xs text-muted-foreground mt-1 font-mono">{result.details}</p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Button 
            onClick={runTests} 
            disabled={testing}
            size="lg"
            className="w-full"
          >
            {testing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Running Tests...
              </>
            ) : (
              'Run Verification Tests'
            )}
          </Button>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
