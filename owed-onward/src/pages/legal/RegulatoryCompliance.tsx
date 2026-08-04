import { SEO } from "@/components/SEO";
import { Link } from "react-router-dom";
import { Scale, ArrowLeft } from "lucide-react";

export default function RegulatoryCompliance() {
  return (
    <>
      <SEO
        title="Regulatory Compliance | Great Lakes Recovery Solutions"
        description="Information about Great Lakes Recovery Solutions' regulatory compliance and operational framework."
        canonical="/legal/compliance"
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
              <Scale className="w-8 h-8 text-primary" />
              <h1 className="text-4xl font-bold text-foreground">Regulatory Compliance</h1>
            </div>

            <p className="text-sm text-muted-foreground mb-8">
              Last Updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>

            <div className="prose prose-slate dark:prose-invert max-w-none space-y-6">
              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">Judgment Recovery Is Not a Collection Agency</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Because all judgments handled by our business are assigned to us, we operate as the legal judgment creditor and enforce judgments on our own behalf.
                </p>
                <p className="text-muted-foreground leading-relaxed mt-4">This means:</p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>We do not collect debts on behalf of others</li>
                  <li>We are not a third-party collection agency</li>
                  <li>We are not subject to FDCPA provisions relating to consumer third-party collections</li>
                  <li>We must avoid using words like "client," "represent," or "law firm"</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  These principles match nationwide case law and the judgment-recovery training framework used in our operations.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">Licensing</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Most states do not require a collection agency license because we collect only debts we legally own.
                </p>
                <p className="text-muted-foreground leading-relaxed mt-4">We comply with:</p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>State civil procedure rules</li>
                  <li>Federal privacy rules (FRCP 5.2)</li>
                  <li>Permissible-purpose requirements of credit and skip-tracing vendors</li>
                  <li>Data security standards for sensitive information</li>
                  <li>All court rules governing assignment, filing, and enforcement</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">Permissible Use of Credit Data</h2>
                <p className="text-muted-foreground leading-relaxed">We access data only:</p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>For legally assigned judgments</li>
                  <li>With strict adherence to the end-user agreements of each vendor</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4 font-semibold">
                  Unauthorized access is prohibited and monitored.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">Data Protection</h2>
                <p className="text-muted-foreground leading-relaxed">We maintain:</p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Encryption in transit and at rest</li>
                  <li>Role-based access controls</li>
                  <li>Redaction rules compliant with FRCP 5.2</li>
                  <li>Secure document retention</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">Operating States</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Great Lakes Recovery Solutions primarily operates in:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Michigan</li>
                  <li>Indiana</li>
                  <li>Illinois</li>
                  <li>Wisconsin</li>
                  <li>Minnesota</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  We comply with all applicable state and federal laws in each jurisdiction.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">Not a Law Firm</h2>
                <p className="text-muted-foreground leading-relaxed font-semibold">
                  Great Lakes Recovery Solutions is not a law firm and does not provide legal advice.
                </p>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  We enforce judgments we own using lawful procedures available to judgment creditors. We do not represent creditors or provide legal services.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">Questions About Compliance</h2>
                <p className="text-muted-foreground leading-relaxed">
                  For regulatory or compliance inquiries, please contact:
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
