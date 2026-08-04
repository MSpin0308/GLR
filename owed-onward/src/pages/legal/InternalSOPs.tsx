import { SEO } from "@/components/SEO";
import { Link } from "react-router-dom";
import { BookOpen, ArrowLeft, Shield, Lock, Database, FileCheck, Gavel, DollarSign } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function InternalSOPs() {
  return (
    <>
      <SEO
        title="Internal SOPs | Great Lakes Recovery Solutions"
        description="Internal standard operating procedures for Great Lakes Recovery Solutions staff."
        canonical="/admin/internal-sops"
      />
      
      <div className="min-h-screen bg-gradient-to-b from-background to-accent/5">
        <div className="container mx-auto px-4 py-12 max-w-4xl">
          <Link
            to="/admin"
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Admin Dashboard
          </Link>

          <div className="bg-card rounded-lg shadow-lg p-8 border border-border">
            <div className="flex items-center gap-3 mb-6">
              <BookOpen className="w-8 h-8 text-primary" />
              <h1 className="text-4xl font-bold text-foreground">Internal Standard Operating Procedures</h1>
            </div>

            <Alert className="mb-8 border-red-500/50 bg-red-500/10">
              <Shield className="h-4 w-4 text-red-500" />
              <AlertDescription className="text-foreground">
                <strong>Confidential:</strong> This document is for internal use only by authorized Great Lakes Recovery Solutions staff.
              </AlertDescription>
            </Alert>

            <p className="text-sm text-muted-foreground mb-8">
              Last Updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>

            <div className="prose prose-slate dark:prose-invert max-w-none space-y-6">
              <section>
                <div className="flex items-center gap-2 mb-4">
                  <Lock className="w-6 h-6 text-primary" />
                  <h2 className="text-2xl font-semibold text-foreground m-0">SOP 1 — Access Control</h2>
                </div>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2">
                  <li>Only authorized staff may view debtor identity or financial data.</li>
                  <li>Access is logged and monitored.</li>
                  <li className="font-semibold text-red-500">No employee may run skip traces on themselves, relatives, or unrelated persons.</li>
                  <li>Violations will result in immediate termination.</li>
                  <li>All staff must sign confidentiality agreements.</li>
                </ul>
              </section>

              <section>
                <div className="flex items-center gap-2 mb-4">
                  <FileCheck className="w-6 h-6 text-primary" />
                  <h2 className="text-2xl font-semibold text-foreground m-0">SOP 2 — Redaction (FRCP 5.2 Compliance)</h2>
                </div>
                <p className="text-muted-foreground leading-relaxed">
                  All documents leaving the business must strip:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li><strong>SSN:</strong> Show only last four digits (e.g., XXX-XX-1234)</li>
                  <li><strong>DOB:</strong> Show only year (e.g., YYYY)</li>
                  <li><strong>Account numbers:</strong> Show only last four digits</li>
                  <li><strong>Minor names:</strong> Use initials only</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4 font-semibold">
                  Double-check all court filings before submission to avoid rejection.
                </p>
              </section>

              <section>
                <div className="flex items-center gap-2 mb-4">
                  <Database className="w-6 h-6 text-primary" />
                  <h2 className="text-2xl font-semibold text-foreground m-0">SOP 3 — Data Vendor Compliance</h2>
                </div>
                <p className="text-muted-foreground leading-relaxed">
                  For vendors such as Clear Choice Credit, LexisNexis, or other skip-tracing services:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Access is <strong>only</strong> for legally assigned judgments</li>
                  <li>Every query must be documented in the debtor file</li>
                  <li className="font-semibold text-red-500">No "curiosity lookups" allowed</li>
                  <li>Home-based access rules must be followed if applicable</li>
                  <li className="font-semibold">Violations result in permanent account termination by the vendor</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  All staff accessing these systems must complete vendor-specific training.
                </p>
              </section>

              <section>
                <div className="flex items-center gap-2 mb-4">
                  <Shield className="w-6 h-6 text-primary" />
                  <h2 className="text-2xl font-semibold text-foreground m-0">SOP 4 — Document Storage</h2>
                </div>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2">
                  <li>All judgments stored in encrypted containers</li>
                  <li>Court documents in separate legal archive</li>
                  <li>Payment logs stored with restricted financial access level</li>
                  <li><strong>No printing</strong> unless legally required</li>
                  <li>Shredding required for any disposal</li>
                  <li>No USB drives or external storage allowed</li>
                  <li>All files must remain on company-approved systems</li>
                </ul>
              </section>

              <section>
                <div className="flex items-center gap-2 mb-4">
                  <Gavel className="w-6 h-6 text-primary" />
                  <h2 className="text-2xl font-semibold text-foreground m-0">SOP 5 — Court Filing Procedures</h2>
                </div>
                <ol className="list-decimal pl-6 text-muted-foreground space-y-2">
                  <li>Double-check for redaction before upload (see SOP 2)</li>
                  <li>Confirm correct county, court, and case number</li>
                  <li>Ensure no prohibited information triggers filing rejection</li>
                  <li>Keep stamped copies in the legal archive folder</li>
                  <li>Update case status in the system immediately after filing</li>
                  <li>Set calendar reminders for response deadlines</li>
                </ol>
                <p className="text-muted-foreground leading-relaxed mt-4 font-semibold">
                  Filing errors can result in dismissal or delays. Accuracy is critical.
                </p>
              </section>

              <section>
                <div className="flex items-center gap-2 mb-4">
                  <DollarSign className="w-6 h-6 text-primary" />
                  <h2 className="text-2xl font-semibold text-foreground m-0">SOP 6 — Debtor Payment Handling</h2>
                </div>
                <ol className="list-decimal pl-6 text-muted-foreground space-y-2">
                  <li>Accept payments only through secure channels</li>
                  <li>Post payments to accounting immediately</li>
                  <li>Reconcile payment logs and garnishment receipts</li>
                  <li>Notify creditor (former owner) only after funds clear</li>
                  <li>Never disclose payment details to unauthorized parties</li>
                  <li>Follow up on returned payments within 24 hours</li>
                </ol>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">SOP 7 — Security Incident Response</h2>
                <p className="text-muted-foreground leading-relaxed">
                  If you suspect a data breach or security incident:
                </p>
                <ol className="list-decimal pl-6 text-muted-foreground space-y-2 mt-2">
                  <li><strong>Immediately</strong> report to your supervisor</li>
                  <li>Do not attempt to investigate on your own</li>
                  <li>Document exactly what you observed</li>
                  <li>Preserve any evidence (screenshots, logs)</li>
                  <li>Do not discuss with anyone outside the security team</li>
                </ol>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">SOP 8 — Client Communication</h2>
                <p className="text-muted-foreground leading-relaxed">
                  When communicating with judgment creditors:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Never promise specific results or timelines</li>
                  <li>Do not provide legal advice</li>
                  <li>Refer to them as "judgment creditors" not "clients"</li>
                  <li>Explain that we own the judgment after assignment</li>
                  <li>All updates must be factual and documented</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">Training & Compliance</h2>
                <p className="text-muted-foreground leading-relaxed">
                  All staff must complete:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Annual privacy and security training</li>
                  <li>FRCP 5.2 redaction training</li>
                  <li>Vendor-specific compliance training</li>
                  <li>Quarterly SOP review and acknowledgment</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">Violation Consequences</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Violations of these SOPs may result in:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Written warning</li>
                  <li>Suspension of access privileges</li>
                  <li>Termination of employment</li>
                  <li>Legal action</li>
                  <li>Criminal prosecution (in cases of fraud or theft)</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">Questions or Concerns</h2>
                <p className="text-muted-foreground leading-relaxed">
                  For questions about these procedures, contact your supervisor or the compliance officer.
                </p>
              </section>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
