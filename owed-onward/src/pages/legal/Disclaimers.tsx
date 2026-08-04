import { SEO } from "@/components/SEO";
import { Link } from "react-router-dom";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function Disclaimers() {
  return (
    <>
      <SEO
        title="Disclaimers | Great Lakes Recovery Solutions"
        description="Important disclaimers and limitations regarding Great Lakes Recovery Solutions services."
        canonical="/legal/disclaimers"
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
              <AlertTriangle className="w-8 h-8 text-primary" />
              <h1 className="text-4xl font-bold text-foreground">Disclaimers</h1>
            </div>

            <p className="text-sm text-muted-foreground mb-8">
              Last Updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>

            <Alert className="mb-8 border-yellow-500/50 bg-yellow-500/10">
              <AlertTriangle className="h-4 w-4 text-yellow-500" />
              <AlertDescription className="text-foreground">
                <strong>Important:</strong> Please read these disclaimers carefully before using our services.
              </AlertDescription>
            </Alert>

            <div className="prose prose-slate dark:prose-invert max-w-none space-y-6">
              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">1. No Legal Advice</h2>
                <p className="text-muted-foreground leading-relaxed font-semibold">
                  Great Lakes Recovery Solutions is not a law firm, does not provide legal advice, and does not act as an attorney or legal representative for any party.
                </p>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  Nothing on this website, in our communications, or within our platform should be interpreted as legal guidance, legal interpretation, or legal strategy.
                </p>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  Any information provided:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Is for general informational purposes only,</li>
                  <li>Is not tailored to any specific legal situation, and</li>
                  <li>Should not be relied on as a substitute for independent legal counsel.</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4 font-semibold">
                  Users are strongly encouraged to consult a licensed attorney if they require legal advice.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">2. Not a Collection Agency</h2>
                <p className="text-muted-foreground leading-relaxed font-semibold">
                  We do not collect debts on behalf of others.
                </p>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  All judgments handled by our business are acquired through a valid Assignment of Judgment, making us the legal judgment creditor.
                </p>
                <p className="text-muted-foreground leading-relaxed mt-4">Therefore:</p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>We do not operate as a third-party collection agency</li>
                  <li>The FDCPA does not apply to us in the capacity of a third-party debt collector</li>
                  <li>We do not represent any creditor in any enforcement action</li>
                  <li>We enforce judgments on our own behalf and in our own name, after legal assignment is complete.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">3. No Guarantee of Results</h2>
                <p className="text-muted-foreground leading-relaxed font-semibold">
                  Judgment recovery is inherently unpredictable.
                </p>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  We make no guarantees concerning:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Whether a debtor will pay</li>
                  <li>Whether assets can be located</li>
                  <li>Whether garnishments or levies will succeed</li>
                  <li>Time required to enforce a judgment</li>
                  <li>Court response times</li>
                  <li>Employer or bank response accuracy</li>
                  <li>The total amount that may ultimately be recovered</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  Actual results vary depending on debtor employment, exemptions, state laws, financial condition, timing, court procedures, and third-party cooperation.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">4. Accuracy of Information</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Information submitted by original judgment creditors—including case files, documents, balances, and debtor details—must be accurate.
                </p>
                <p className="text-muted-foreground leading-relaxed mt-4 font-semibold">
                  We assume no liability for errors, omissions, or incorrect information provided by creditors or third parties.
                </p>
                <p className="text-muted-foreground leading-relaxed mt-4">Before assignment:</p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>We rely entirely on the information you provide</li>
                  <li>We do not independently verify the accuracy of every detail until the enforcement stage</li>
                  <li>Any misrepresentation may result in rejection of the judgment</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">5. Court Rules and Procedures Vary by State</h2>
                <p className="text-muted-foreground leading-relaxed">
                  All materials and examples on this website describe general judgment enforcement processes.
                </p>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  Every state has different:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Statutes</li>
                  <li>Civil procedure rules</li>
                  <li>Filing requirements</li>
                  <li>Garnishment limits</li>
                  <li>Recording requirements</li>
                  <li>Local court variations</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4 font-semibold">
                  We do not guarantee that information presented applies to every jurisdiction.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">6. Permissible Purpose Data Use</h2>
                <p className="text-muted-foreground leading-relaxed">
                  We use third-party data sources (skip tracing, credit-related services, public records, vendor databases) strictly for the purpose of enforcing legally assigned judgments.
                </p>
                <p className="text-muted-foreground leading-relaxed mt-4">We do not:</p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Access credit or skip-trace data for unauthorized purposes</li>
                  <li>Provide creditors direct access to these databases</li>
                  <li>Use data for marketing or any unrelated purpose</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  As required by law and vendor agreement terms, all access is logged and restricted.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">7. No Attorney-Client Relationship</h2>
                <p className="text-muted-foreground leading-relaxed font-semibold">
                  Your use of this website or platform does not create:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>An attorney-client relationship</li>
                  <li>A fiduciary relationship</li>
                  <li>A legal representation agreement</li>
                  <li>Any advisory relationship</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  You are not our "client." You are an individual who may choose to assign a judgment to us through a separate legal contract.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">8. Notarization and Document Execution</h2>
                <p className="text-muted-foreground leading-relaxed">
                  We facilitate the execution of contracts through:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Remote Online Notarization (Proof.com)</li>
                  <li>Traditional in-person notarization</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4">We are not responsible for:</p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Creditor failure to correctly complete identity verification</li>
                  <li>Notarial delays</li>
                  <li>Uploading, scanning, or document errors outside our control</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">9. No Warranty of Availability or System Uptime</h2>
                <p className="text-muted-foreground leading-relaxed">We do not guarantee:</p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Continuous website availability</li>
                  <li>Portal uptime</li>
                  <li>Error-free operation</li>
                  <li>Uninterrupted access</li>
                  <li>Compatibility with every device or browser</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  System maintenance or third-party outages may occur without notice.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">10. Third-Party Links & Services</h2>
                <p className="text-muted-foreground leading-relaxed">
                  This site may link to third-party websites, including:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Skip-trace vendors</li>
                  <li>Notarization services</li>
                  <li>Payment processors</li>
                  <li>Courts or e-filing portals</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4 font-semibold">
                  We are not responsible for:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Their content</li>
                  <li>Their accuracy</li>
                  <li>Their availability</li>
                  <li>Their security practices</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  Use of these services is at your own discretion.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">11. Enforcement Decisions at Our Discretion</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Once a judgment is assigned to us, we have sole authority to determine:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Enforcement strategy</li>
                  <li>Priority of actions</li>
                  <li>Timing of filings</li>
                  <li>Which remedies are pursued</li>
                  <li>Whether to pursue enforcement at all</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4 font-semibold">
                  We do not guarantee that any specific action will be taken.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">12. Compliance With Law</h2>
                <p className="text-muted-foreground leading-relaxed">Our operations comply with:</p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Federal Rule of Civil Procedure 5.2 (Privacy Protections)</li>
                  <li>State civil procedure rules</li>
                  <li>Permissible-purpose standards for data vendors</li>
                  <li>Applicable state and federal privacy laws</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  However, laws change frequently. We do not guarantee that information on this website reflects the most recent updates.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">13. Limitation of Liability</h2>
                <p className="text-muted-foreground leading-relaxed font-semibold">
                  To the fullest extent permitted by law:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>We are not responsible for indirect, incidental, or consequential damages</li>
                  <li>We are not responsible for court errors, filing delays, or misapplied levies</li>
                  <li>We are not responsible for losses arising from debtor insolvency or exemptions</li>
                  <li>Your use of our platform is strictly at your own risk.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">14. Contact</h2>
                <p className="text-muted-foreground leading-relaxed">
                  For questions about these disclaimers, contact:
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
