import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { FileText, AlertTriangle, CheckCircle2, Search, Copy, Download } from "lucide-react";

// All available merge fields in the system
const AVAILABLE_MERGE_FIELDS = {
  debtor: [
    { field: "{{debtor_name}}", description: "Full name of the debtor" },
    { field: "{{debtor_address}}", description: "Full address (line1, city, state, zip)" },
    { field: "{{debtor_address_line1}}", description: "Street address" },
    { field: "{{debtor_city}}", description: "City" },
    { field: "{{debtor_state}}", description: "State" },
    { field: "{{debtor_zip}}", description: "ZIP code" },
    { field: "{{debtor_county}}", description: "County" },
    { field: "{{debtor_ssn_last4}}", description: "Last 4 of SSN" },
    { field: "{{debtor_dob}}", description: "Date of birth" },
    { field: "{{debtor_phone}}", description: "Phone number" },
    { field: "{{debtor_email}}", description: "Email address" },
  ],
  creditor: [
    { field: "{{creditor_name}}", description: "Creditor/organization name" },
    { field: "{{creditor_address}}", description: "Creditor address" },
    { field: "{{creditor_representative}}", description: "Creditor representative name" },
    { field: "{{creditor_representative_title}}", description: "Representative title" },
  ],
  judgment: [
    { field: "{{judgment_amount}}", description: "Original judgment amount" },
    { field: "{{judgment_date}}", description: "Date judgment was entered" },
    { field: "{{judgment_state}}", description: "State of judgment" },
    { field: "{{court_name}}", description: "Name of the court" },
    { field: "{{court_case_number}}", description: "Court case number" },
    { field: "{{case_number}}", description: "Internal case number" },
    { field: "{{interest_rate}}", description: "Annual interest rate" },
    { field: "{{interest_accrued}}", description: "Total interest accrued" },
    { field: "{{total_due}}", description: "Total amount due (principal + interest + costs)" },
    { field: "{{total_with_interest}}", description: "Principal plus interest" },
    { field: "{{costs_to_recover}}", description: "Recoverable costs" },
  ],
  employer: [
    { field: "{{employer_name}}", description: "Employer name" },
    { field: "{{employer_address}}", description: "Employer full address" },
    { field: "{{employer_city}}", description: "Employer city" },
    { field: "{{employer_state}}", description: "Employer state" },
    { field: "{{employer_zip}}", description: "Employer ZIP" },
    { field: "{{employer_contact}}", description: "Employer contact person" },
    { field: "{{employer_phone}}", description: "Employer phone" },
    { field: "{{employer_fax}}", description: "Employer fax" },
  ],
  bank: [
    { field: "{{bank_name}}", description: "Bank name" },
    { field: "{{bank_address}}", description: "Bank address" },
    { field: "{{account_last4}}", description: "Last 4 of account number" },
  ],
  dates: [
    { field: "{{current_date}}", description: "Today's date" },
    { field: "{{response_due_date}}", description: "Response due date" },
    { field: "{{hearing_date}}", description: "Hearing date" },
    { field: "{{filing_date}}", description: "Filing date" },
    { field: "{{service_date}}", description: "Date of service" },
  ],
  court_officials: [
    { field: "{{sheriff_name}}", description: "Sheriff name" },
    { field: "{{sheriff_address}}", description: "Sheriff office address" },
    { field: "{{sheriff_phone}}", description: "Sheriff phone" },
    { field: "{{clerk_name}}", description: "Court clerk name" },
    { field: "{{judge_name}}", description: "Judge name" },
  ],
  company: [
    { field: "{{company_name}}", description: "JRS company name" },
    { field: "{{company_address}}", description: "JRS address" },
    { field: "{{company_phone}}", description: "JRS phone" },
    { field: "{{company_email}}", description: "JRS email" },
    { field: "{{notary_name}}", description: "Notary name" },
    { field: "{{notary_commission_expires}}", description: "Notary expiration date" },
  ],
};

export default function TemplateFieldChecker() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);

  // Fetch all templates
  const { data: templates, isLoading } = useQuery({
    queryKey: ["all-templates"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("document_templates")
        .select("*")
        .order("template_name");
      if (error) throw error;
      return data;
    },
  });

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  };

  const downloadFieldReference = () => {
    let content = "MERGE FIELD REFERENCE GUIDE\n";
    content += "============================\n\n";
    
    Object.entries(AVAILABLE_MERGE_FIELDS).forEach(([category, fields]) => {
      content += `\n${category.toUpperCase()}\n`;
      content += "-".repeat(30) + "\n";
      fields.forEach(f => {
        content += `${f.field.padEnd(35)} - ${f.description}\n`;
      });
    });

    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "merge_field_reference.txt";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Reference downloaded");
  };

  const allFields = Object.values(AVAILABLE_MERGE_FIELDS).flat();
  const filteredFields = searchTerm 
    ? allFields.filter(f => 
        f.field.toLowerCase().includes(searchTerm.toLowerCase()) || 
        f.description.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : allFields;

  return (
    <DashboardLayout userRole="admin">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Template Field Checker</h1>
            <p className="text-muted-foreground">
              View all available merge fields and verify template configurations
            </p>
          </div>
          <Button onClick={downloadFieldReference} variant="outline" className="gap-2">
            <Download className="h-4 w-4" />
            Download Reference
          </Button>
        </div>

        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Template Format Requirements</AlertTitle>
          <AlertDescription>
            All merge fields must use the exact format <code className="bg-muted px-1 rounded">{`{{field_name}}`}</code> with double curly braces.
            The system will replace these with actual values when generating documents.
          </AlertDescription>
        </Alert>

        <Tabs defaultValue="fields" className="space-y-4">
          <TabsList>
            <TabsTrigger value="fields">Available Fields</TabsTrigger>
            <TabsTrigger value="templates">Template Status</TabsTrigger>
          </TabsList>

          <TabsContent value="fields" className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search fields..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {Object.entries(AVAILABLE_MERGE_FIELDS).map(([category, fields]) => (
                <Card key={category}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base capitalize">{category.replace(/_/g, " ")}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-48">
                      <div className="space-y-1">
                        {fields
                          .filter(f => 
                            !searchTerm || 
                            f.field.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            f.description.toLowerCase().includes(searchTerm.toLowerCase())
                          )
                          .map((f) => (
                            <div 
                              key={f.field} 
                              className="flex items-center justify-between p-2 rounded hover:bg-muted/50 cursor-pointer group"
                              onClick={() => copyToClipboard(f.field)}
                            >
                              <div>
                                <code className="text-xs bg-muted px-1 rounded">{f.field}</code>
                                <p className="text-xs text-muted-foreground">{f.description}</p>
                              </div>
                              <Copy className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                          ))}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="templates" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Template Status</CardTitle>
                <CardDescription>
                  View all configured templates and their file paths
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <p className="text-muted-foreground">Loading templates...</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Template Name</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>State</TableHead>
                        <TableHead>File Path</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {templates?.map((template) => (
                        <TableRow key={template.id}>
                          <TableCell className="font-medium">{template.name}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{template.category}</Badge>
                          </TableCell>
                          <TableCell>{template.document_type || "All"}</TableCell>
                          <TableCell className="font-mono text-xs max-w-xs truncate">
                            {template.template_file_path || "Not set"}
                          </TableCell>
                          <TableCell>
                            {template.is_active ? (
                              <Badge className="bg-green-600">
                                <CheckCircle2 className="h-3 w-3 mr-1" />
                                Active
                              </Badge>
                            ) : (
                              <Badge variant="secondary">Inactive</Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Important: Template Files Must Be Manually Verified</AlertTitle>
              <AlertDescription>
                <p className="mb-2">
                  This tool cannot read the contents of uploaded .docx files. You must manually verify that:
                </p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Each template file contains the correct merge fields from the reference above</li>
                  <li>Merge fields use the exact format: <code className="bg-red-100 px-1 rounded">{`{{field_name}}`}</code></li>
                  <li>No typos or variations in field names</li>
                  <li>The file path in the database matches the actual file in storage</li>
                </ul>
              </AlertDescription>
            </Alert>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
