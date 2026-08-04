import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { 
  Upload, Download, FileSpreadsheet, CheckCircle, AlertTriangle, 
  XCircle, ChevronDown, FileArchive, Info, FileText
} from "lucide-react";
import { toast } from "sonner";
import { 
  generateCSVTemplateWithInstructions, 
  ALL_CSV_COLUMNS, 
  REQUIRED_COLUMNS,
  parseCSVRow, 
  mapCSVRowToCaseData,
  getTemplateStats,
  type ParsedCaseRow 
} from "@/lib/bulkIntakeTemplates";

interface BulkCSVUploadProps {
  onCasesImported: (cases: any[]) => void;
  onCancel: () => void;
}

export function BulkCSVUpload({ onCasesImported, onCancel }: BulkCSVUploadProps) {
  const csvInputRef = useRef<HTMLInputElement>(null);
  const zipInputRef = useRef<HTMLInputElement>(null);
  
  const [parsedRows, setParsedRows] = useState<ParsedCaseRow[]>([]);
  const [isParsing, setIsParsing] = useState(false);
  const [csvFileName, setCsvFileName] = useState<string>("");
  const [zipFileName, setZipFileName] = useState<string>("");
  const [validationOpen, setValidationOpen] = useState(true);

  const stats = getTemplateStats();

  const handleDownloadTemplate = () => {
    const csv = generateCSVTemplateWithInstructions();
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bulk_case_submission_template.csv';
    document.body.appendChild(a);
    a.click();
    URL.revokeObjectURL(url);
    document.body.removeChild(a);
    toast.success("Template downloaded with instructions");
  };

  const handleCSVUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.csv')) {
      toast.error("Please upload a CSV file");
      return;
    }

    setIsParsing(true);
    setCsvFileName(file.name);

    try {
      const text = await file.text();
      const lines = text.split('\n').filter(line => line.trim() && !line.startsWith('#'));
      
      if (lines.length < 2) {
        toast.error("CSV file must have at least a header row and one data row");
        setIsParsing(false);
        return;
      }

      // Parse header
      const headers = parseCSVLine(lines[0]);
      
      // Parse data rows
      const rows: ParsedCaseRow[] = [];
      for (let i = 1; i < lines.length; i++) {
        const rowData = parseCSVLine(lines[i]);
        if (rowData.some(cell => cell.trim())) { // Skip empty rows
          const parsed = parseCSVRow(rowData, headers, i + 1);
          rows.push(parsed);
        }
      }

      setParsedRows(rows);
      
      const validCount = rows.filter(r => r.isValid).length;
      const invalidCount = rows.filter(r => !r.isValid).length;
      
      if (invalidCount > 0) {
        toast.warning(`Parsed ${rows.length} cases: ${validCount} valid, ${invalidCount} with errors`);
      } else {
        toast.success(`Successfully parsed ${validCount} cases`);
      }
    } catch (error) {
      console.error("CSV parse error:", error);
      toast.error("Failed to parse CSV file");
    } finally {
      setIsParsing(false);
    }
  };

  const handleZIPUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.zip')) {
      toast.error("Please upload a ZIP file");
      return;
    }

    setZipFileName(file.name);
    toast.success(`ZIP file "${file.name}" attached. Attachments will be mapped by folder name.`);
  };

  const handleImport = () => {
    const validRows = parsedRows.filter(r => r.isValid);
    if (validRows.length === 0) {
      toast.error("No valid cases to import");
      return;
    }

    const cases = validRows.map(row => mapCSVRowToCaseData(row));
    onCasesImported(cases);
  };

  const validCount = parsedRows.filter(r => r.isValid).length;
  const invalidCount = parsedRows.filter(r => !r.isValid).length;
  const warningCount = parsedRows.filter(r => r.warnings.length > 0).length;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileSpreadsheet className="h-5 w-5" />
          CSV Bulk Import
        </CardTitle>
        <CardDescription>
          Upload a CSV file with multiple cases. Download our template for the correct format.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Template Download */}
        <div className="flex items-center gap-4 p-4 bg-muted/50 rounded-lg">
          <FileText className="h-8 w-8 text-muted-foreground" />
          <div className="flex-1">
            <p className="font-medium">CSV Template with Instructions</p>
            <p className="text-sm text-muted-foreground">
              {stats.total} fields across {stats.categories} categories ({stats.required} required, {stats.optional} optional)
            </p>
          </div>
          <Button variant="outline" onClick={handleDownloadTemplate}>
            <Download className="h-4 w-4 mr-2" />
            Download Template
          </Button>
        </div>

        {/* ZIP Structure Info */}
        <div className="p-4 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg">
          <div className="flex items-start gap-3">
            <FileArchive className="h-5 w-5 text-blue-600 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium text-blue-900 dark:text-blue-100 mb-1">ZIP Folder Structure</p>
              <p className="text-blue-700 dark:text-blue-300 mb-2">
                To attach photos/documents, create a ZIP with folders matching the "Attachments Folder Name" column:
              </p>
              <pre className="text-xs bg-blue-100 dark:bg-blue-900/50 p-2 rounded font-mono">
{`uploaded_attachments.zip
├── john_smith_001/
│   ├── debtor_photo.jpg
│   ├── vehicle.jpg
│   └── judgment.pdf
└── jane_doe_002/
    └── facebook_screenshot.png`}
              </pre>
            </div>
          </div>
        </div>

        {/* CSV Upload */}
        <div className="space-y-2">
          <input
            type="file"
            ref={csvInputRef}
            onChange={handleCSVUpload}
            accept=".csv"
            className="hidden"
          />
          <Button 
            variant="outline" 
            className="w-full h-24 border-dashed"
            onClick={() => csvInputRef.current?.click()}
            disabled={isParsing}
          >
            <div className="flex flex-col items-center gap-2">
              <Upload className="h-6 w-6" />
              {csvFileName ? (
                <span className="text-sm">{csvFileName}</span>
              ) : (
                <span className="text-sm">Click to upload CSV file</span>
              )}
            </div>
          </Button>
        </div>

        {/* ZIP Upload (Optional) */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium">
            <FileArchive className="h-4 w-4" />
            Attachments ZIP (Optional)
          </div>
          <input
            type="file"
            ref={zipInputRef}
            onChange={handleZIPUpload}
            accept=".zip"
            className="hidden"
          />
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => zipInputRef.current?.click()}
          >
            {zipFileName ? (
              <>
                <CheckCircle className="h-4 w-4 mr-2 text-green-600" />
                {zipFileName}
              </>
            ) : (
              <>
                <Upload className="h-4 w-4 mr-2" />
                Upload ZIP with attachments
              </>
            )}
          </Button>
          <p className="text-xs text-muted-foreground">
            ZIP folders must match the 'attachments_folder' column in CSV
          </p>
        </div>

        {/* Parsing Progress */}
        {isParsing && (
          <div className="space-y-2">
            <p className="text-sm">Parsing CSV...</p>
            <Progress value={50} className="h-2" />
          </div>
        )}

        {/* Validation Results */}
        {parsedRows.length > 0 && (
          <Collapsible open={validationOpen} onOpenChange={setValidationOpen}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="w-full justify-between">
                <span className="flex items-center gap-2">
                  <Info className="h-4 w-4" />
                  Validation Results ({parsedRows.length} rows)
                </span>
                <div className="flex items-center gap-2">
                  {validCount > 0 && (
                    <Badge variant="outline" className="text-green-600">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      {validCount} valid
                    </Badge>
                  )}
                  {invalidCount > 0 && (
                    <Badge variant="outline" className="text-red-600">
                      <XCircle className="h-3 w-3 mr-1" />
                      {invalidCount} errors
                    </Badge>
                  )}
                  {warningCount > 0 && (
                    <Badge variant="outline" className="text-yellow-600">
                      <AlertTriangle className="h-3 w-3 mr-1" />
                      {warningCount} warnings
                    </Badge>
                  )}
                  <ChevronDown className={`h-4 w-4 transition-transform ${validationOpen ? 'rotate-180' : ''}`} />
                </div>
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <ScrollArea className="h-[300px] mt-2 border rounded-lg">
                <div className="p-2 space-y-2">
                  {parsedRows.map((row, idx) => (
                    <div 
                      key={idx}
                      className={`p-3 rounded-lg border ${
                        row.isValid 
                          ? row.warnings.length > 0 
                            ? 'bg-yellow-50 border-yellow-200' 
                            : 'bg-green-50 border-green-200'
                          : 'bg-red-50 border-red-200'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium text-sm">
                          Row {row.rowNumber}: {row.data.debtor_first_name} {row.data.debtor_last_name}
                        </span>
                        {row.isValid ? (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-600" />
                        )}
                      </div>
                      {row.errors.length > 0 && (
                        <ul className="text-xs text-red-600 list-disc list-inside">
                          {row.errors.map((err, i) => (
                            <li key={i}>{err}</li>
                          ))}
                        </ul>
                      )}
                      {row.warnings.length > 0 && (
                        <ul className="text-xs text-yellow-600 list-disc list-inside mt-1">
                          {row.warnings.map((warn, i) => (
                            <li key={i}>{warn}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CollapsibleContent>
          </Collapsible>
        )}

        {/* Import Summary */}
        {parsedRows.length > 0 && validCount > 0 && (
          <Alert>
            <CheckCircle className="h-4 w-4" />
            <AlertTitle>Ready to Import</AlertTitle>
            <AlertDescription>
              {validCount} case{validCount > 1 ? 's' : ''} ready for import.
              {invalidCount > 0 && ` ${invalidCount} row(s) with errors will be skipped.`}
            </AlertDescription>
          </Alert>
        )}

        {/* Actions */}
        <div className="flex gap-2 justify-end">
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button 
            onClick={handleImport}
            disabled={validCount === 0}
          >
            <Upload className="h-4 w-4 mr-2" />
            Import {validCount} Case{validCount !== 1 ? 's' : ''}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Parse a single CSV line, handling quoted fields with commas
 */
function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  
  result.push(current.trim());
  return result;
}
