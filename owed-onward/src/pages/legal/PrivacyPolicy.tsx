import { SEO } from "@/components/SEO";
import { Link } from "react-router-dom";
import { Shield, ArrowLeft } from "lucide-react";

export default function PrivacyPolicy() {
  return (
    <>
      <SEO
        title="Privacy Policy | Great Lakes Recovery Solutions"
        description="How Great Lakes Recovery Solutions collects, uses, and protects personal information in judgment recovery operations."
        canonical="/legal/privacy-policy"
      />
      
      <div className="min-h-screen bg-gradient-to-b from-background to-accent/5">
        <div className="container mx-auto px-4 py-12 max-w-4xl">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>

          <div className="bg-card rounded-lg shadow-lg p-8 border border-border">
            <div className="flex items-center gap-3 mb-6">
              <Shield className="w-8 h-8 text-primary" />
              <h1 className="text-4xl font-bold text-foreground">Privacy Policy</h1>
            </div>

            <p className="text-sm text-muted-foreground mb-8">
              Last Updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>

            <div className="prose prose-slate dark:prose-invert max-w-none space-y-6">
              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">1. Who We Are</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Great Lakes Recovery Solutions ("Company", "we", "our", "us") operates a judgment-recovery platform that evaluates civil court judgments for potential purchase or assignment. Once a judgment is assigned, we become the legal judgment creditor and enforce the judgment in our own name.
                </p>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  This Privacy Policy explains how we collect, use, store, and protect personal information of:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Original judgment creditors submitting judgments for evaluation</li>
                  <li>Judgment debtors whose data is contained in those judgments</li>
                  <li>Third parties involved in enforcement actions</li>
                  <li>Users of our website, portal, and services</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  Because we operate as an assignee-creditor, not a collection agency, we handle sensitive information strictly for legally permissible purposes, consistent with federal and state law and court privacy rules.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">2. Information We Collect</h2>
                
                <h3 className="text-xl font-semibold text-foreground mb-3 mt-6">2.1 Information Submitted by Creditors</h3>
                <p className="text-muted-foreground leading-relaxed">
                  When you submit a judgment to us, we collect:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Your name, contact information</li>
                  <li>Judgment documents</li>
                  <li>Supporting evidence or supplemental materials</li>
                  <li>Payment details (if receiving proceeds from collections)</li>
                </ul>

                <h3 className="text-xl font-semibold text-foreground mb-3 mt-6">2.2 Information About Judgment Debtors</h3>
                <p className="text-muted-foreground leading-relaxed">
                  We may collect or obtain debtor data contained in court filings, public records, and skip-tracing sources, including:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Names, aliases, addresses, phone numbers</li>
                  <li>Partial SSN (only last 4 digits), partial DOB (year only)</li>
                  <li>Publicly recorded financial information</li>
                  <li>Employment or income information</li>
                  <li>Bank or financial account identifiers (redacted to legal limits)</li>
                  <li>Real property and asset records</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4 font-semibold">
                  We never collect, display, or store full SSNs, full DOBs, or full account numbers in customer-facing documents, consistent with Federal Rule of Civil Procedure 5.2 and state privacy rules.
                </p>

                <h3 className="text-xl font-semibold text-foreground mb-3 mt-6">2.3 Technical Information</h3>
                <p className="text-muted-foreground leading-relaxed">We may collect:</p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>IP addresses</li>
                  <li>Device information</li>
                  <li>Usage logs</li>
                  <li>Portal authentication metadata</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">3. How We Use Information</h2>
                <p className="text-muted-foreground leading-relaxed">
                  We use collected information only for legally permissible judgment enforcement activities, including:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Evaluating judgments for assignment</li>
                  <li>Executing assignment documents</li>
                  <li>Filing court documents</li>
                  <li>Conducting post-judgment discovery</li>
                  <li>Locating debtor assets using permissible-purpose data sources</li>
                  <li>Directing levying officers</li>
                  <li>Processing debtor payments</li>
                  <li>Remitting creditor proceeds</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4 font-semibold">
                  We do not sell personal data for marketing purposes.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">4. Legal Basis for Processing</h2>
                <p className="text-muted-foreground leading-relaxed">We process data based on:</p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Legitimate interest as the legal assignee-creditor</li>
                  <li>Compliance with court rules and statutory enforcement procedures</li>
                  <li>Contractual requirements between you and us</li>
                  <li>Permissible-purpose rules required by data vendors</li>
                  <li>Legal obligations such as responding to subpoenas or court orders</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">5. Data Sources</h2>
                <p className="text-muted-foreground leading-relaxed">We may collect data from:</p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Documents you upload</li>
                  <li>Federal, state, and county public record databases</li>
                  <li>Courts and filings</li>
                  <li>Employment or banking subpoenas</li>
                  <li>Third-party skip tracing providers</li>
                  <li>Credit-related permissible-purpose vendors</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  Each vendor has its own "end-user" agreement, and we strictly follow those rules. Any misuse results in immediate termination of access; therefore, we restrict internal access tightly.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">6. How We Protect Your Data</h2>
                <p className="text-muted-foreground leading-relaxed">We employ:</p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Role-based access controls</li>
                  <li>Encryption in transit and at rest</li>
                  <li>Data redaction compliant with court filing rules</li>
                  <li>Secure storage isolated from public access</li>
                  <li>Logging and audit trails</li>
                  <li>Mandatory compliance with third-party vendor privacy policies</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4 font-semibold">
                  We never store full credit bureau data inside the customer portal.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">7. Sharing of Information</h2>
                <p className="text-muted-foreground leading-relaxed">We may share information only with:</p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Courts and clerks</li>
                  <li>Notaries (including remote online notaries such as Proof.com)</li>
                  <li>Levying officers (sheriffs/constables)</li>
                  <li>Financial institutions served with legal process</li>
                  <li>Employers served with garnishments</li>
                  <li>Third-party service providers strictly for enforcement</li>
                  <li>State agencies (when legally required)</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4 font-semibold">
                  We never share data with external parties for marketing.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">8. Judgment Debtor Notice</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Debtor information is collected strictly for:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Enforcement of a legally assigned judgment</li>
                  <li>Compliance with statutory procedures</li>
                  <li>Execution of lawful wage garnishments, levies, and discovery requests</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  Debtors may request information regarding:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Amount owed</li>
                  <li>Records of payment</li>
                  <li>Accuracy of identifiable information</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  We will delete debtor data only when legally permissible; court documents and statutory records cannot be deleted.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">9. Data Retention</h2>
                <p className="text-muted-foreground leading-relaxed">We retain data:</p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>For as long as a judgment remains enforceable</li>
                  <li>As required by law for financial and judicial recordkeeping</li>
                  <li>No less than the statutory enforcement period (varies by state)</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">10. Your Rights</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Depending on your jurisdiction, you may have rights to:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Access your information</li>
                  <li>Request corrections</li>
                  <li>Request limits on processing</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  We reserve the right to deny deletion requests where prohibited by law.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">11. Changes to Policy</h2>
                <p className="text-muted-foreground leading-relaxed">
                  We may update this policy and will notify users of material changes.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">12. Contact</h2>
                <p className="text-muted-foreground leading-relaxed">
                  For questions about this Privacy Policy, please contact:
                </p>
                <div className="bg-muted p-4 rounded-lg mt-4">
                  <p className="text-muted-foreground"><strong>Great Lakes Recovery Solutions</strong></p>
                  <p className="text-muted-foreground text-sm mt-2">[Business Address - To Be Added]</p>
                  <p className="text-muted-foreground text-sm">Phone: [To Be Added]</p>
                  <p className="text-muted-foreground text-sm">Email: [To Be Added]</p>
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
