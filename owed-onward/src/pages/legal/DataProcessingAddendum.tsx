import { SEO } from "@/components/SEO";
import { Link } from "react-router-dom";
import { Database, ArrowLeft } from "lucide-react";

export default function DataProcessingAddendum() {
  return (
    <>
      <SEO
        title="Data Processing Addendum | Great Lakes Recovery Solutions"
        description="Data processing agreement for judgment creditors using Great Lakes Recovery Solutions."
        canonical="/legal/dpa"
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
              <Database className="w-8 h-8 text-primary" />
              <h1 className="text-4xl font-bold text-foreground">Data Processing Addendum</h1>
            </div>

            <p className="text-sm text-muted-foreground mb-8">
              Last Updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>

            <div className="prose prose-slate dark:prose-invert max-w-none space-y-6">
              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">Purpose</h2>
                <p className="text-muted-foreground leading-relaxed">
                  This DPA describes how we handle personal data submitted by original judgment owners ("Creditor") through our platform.
                </p>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  Because you assign your judgment to us, we are not a third-party processor in the normal sense.
                </p>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  However, before assignment is complete, we temporarily hold information on your behalf to evaluate the judgment.
                </p>
                <p className="text-muted-foreground leading-relaxed mt-4">Thus:</p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li><strong>Before assignment:</strong> we are a data processor for the creditor</li>
                  <li><strong>After assignment:</strong> we become the data controller/owner</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">1. Definitions</h2>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2">
                  <li><strong>Controller</strong> – You (creditor) before assignment; Us after assignment.</li>
                  <li><strong>Processor</strong> – Us before assignment, evaluating the judgment.</li>
                  <li><strong>Data Subject</strong> – Debtors, creditors, and associated individuals.</li>
                  <li><strong>Personal Data</strong> – Any identifying information provided to or collected by us.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">2. Obligations of the Processor (Before Assignment)</h2>
                <p className="text-muted-foreground leading-relaxed">We will:</p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Process data only for judgment evaluation</li>
                  <li>Implement security, redaction, and access controls</li>
                  <li>Comply with privacy laws and FRCP 5.2 redaction requirements</li>
                  <li>Not sell or reuse data</li>
                  <li>Delete, redact, or archive data when legally allowed</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">3. Obligations of the Controller (Creditor)</h2>
                <p className="text-muted-foreground leading-relaxed">You confirm:</p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>You have legal authority to provide the judgment</li>
                  <li>Information submitted is accurate</li>
                  <li>You have lawful grounds to share debtor data</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">4. Transfer to Controller Role</h2>
                <p className="text-muted-foreground leading-relaxed">
                  When you complete the Assignment of Judgment:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>We become legal owner of the data</li>
                  <li>We act as Controller of all judgment-related information</li>
                  <li>We enforce the judgment under our name and responsibility</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">5. Subprocessors</h2>
                <p className="text-muted-foreground leading-relaxed">We may use:</p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Remote online notarization platforms (Proof.com)</li>
                  <li>Skip-tracing vendors</li>
                  <li>Credit-permissible data providers</li>
                  <li>Cloud hosting services</li>
                  <li>Payment processors</li>
                  <li>Court e-filing systems</li>
                  <li>Sheriffs, constables, and levying officers</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  All subprocessors are bound by contractual confidentiality obligations.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">6. Data Security</h2>
                <p className="text-muted-foreground leading-relaxed">We maintain:</p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Encryption in transit and at rest</li>
                  <li>Role-based access controls</li>
                  <li>Confidentiality agreements with all staff</li>
                  <li>Comprehensive audit logs</li>
                  <li>Segregated storage of sensitive data</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">7. Data Retention</h2>
                <p className="text-muted-foreground leading-relaxed">
                  We retain all information for:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>The legal life of the judgment</li>
                  <li>Statutory audit requirements</li>
                  <li>Court recordkeeping obligations</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  We do not delete judgment data still under enforcement.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">8. Your Rights</h2>
                <p className="text-muted-foreground leading-relaxed">
                  For data protection inquiries, you may:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Request access to your data</li>
                  <li>Request corrections</li>
                  <li>Request deletion (where legally permitted)</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  Requests must be submitted in writing to the contact information below.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">9. Contact</h2>
                <p className="text-muted-foreground leading-relaxed">
                  For questions about data processing, please contact:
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
