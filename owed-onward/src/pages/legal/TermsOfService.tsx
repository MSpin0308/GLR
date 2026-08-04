import { SEO } from "@/components/SEO";
import { Link } from "react-router-dom";
import { FileText, ArrowLeft } from "lucide-react";

export default function TermsOfService() {
  return (
    <>
      <SEO
        title="Terms of Service | Great Lakes Recovery Solutions"
        description="Terms and conditions for using Great Lakes Recovery Solutions judgment recovery platform."
        canonical="/legal/terms-of-service"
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
              <FileText className="w-8 h-8 text-primary" />
              <h1 className="text-4xl font-bold text-foreground">Terms of Service</h1>
            </div>

            <p className="text-sm text-muted-foreground mb-8">
              Last Updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>

            <div className="prose prose-slate dark:prose-invert max-w-none space-y-6">
              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">1. Acceptance of Terms</h2>
                <p className="text-muted-foreground leading-relaxed">
                  By accessing this website, creating an account, submitting a judgment, using our portal, or interacting with our services, you agree to be bound by these Terms of Service and all related policies including the <Link to="/legal/privacy-policy" className="text-primary hover:underline">Privacy Policy</Link>, <Link to="/legal/cookie-policy" className="text-primary hover:underline">Cookie Policy</Link>, <Link to="/legal/compliance" className="text-primary hover:underline">Regulatory Compliance Statement</Link>, <Link to="/legal/disclaimers" className="text-primary hover:underline">Disclaimers Page</Link>, and <Link to="/legal/dpa" className="text-primary hover:underline">Data Processing Addendum</Link>.
                </p>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  If you do not agree, you must stop using this website immediately.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">2. Nature of Our Business</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Great Lakes Recovery Solutions operates exclusively as a judgment purchaser and assignee, not as a collection agency.
                </p>
                <p className="text-muted-foreground leading-relaxed mt-4">This means:</p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>You submit your civil judgment to us for evaluation.</li>
                  <li>If approved, you assign or sell the judgment to us using legally valid assignment documents.</li>
                  <li>Once legally assigned and filed with the court, we become the judgment creditor of record.</li>
                  <li>We enforce the judgment in our own name, for our own benefit.</li>
                  <li>You are not hiring us, and we do not represent you.</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  This model is recognized and legally distinct from third-party debt collection.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">3. Nationwide Operation</h2>
                <p className="text-muted-foreground leading-relaxed">
                  We accept, evaluate, and enforce judgments from all 50 U.S. states, U.S. territories, and the District of Columbia, subject to legality in each jurisdiction.
                </p>
                
                <h3 className="text-xl font-semibold text-foreground mb-3 mt-6">Enforcement Location</h3>
                <p className="text-muted-foreground leading-relaxed">
                  Judgment enforcement occurs in the state and court where the judgment was originally awarded, in accordance with that state's:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Civil procedure</li>
                  <li>Garnishment laws</li>
                  <li>Exemption rules</li>
                  <li>Filing requirements</li>
                  <li>Court deadlines</li>
                  <li>Sheriff/constable policies</li>
                </ul>

                <h3 className="text-xl font-semibold text-foreground mb-3 mt-6">Contract Location</h3>
                <p className="text-muted-foreground leading-relaxed">
                  All contracts (e.g., Terms of Service, assignment agreements, platform usage agreements) are governed by:
                </p>
                <p className="text-muted-foreground leading-relaxed mt-4 font-semibold">
                  State of Michigan law (excluding its conflict-of-law rules)
                </p>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  This dual-structure ensures both:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Legal consistency for your business agreements</li>
                  <li>Compliance with each jurisdiction's enforcement laws</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">4. Eligibility to Submit Judgments</h2>
                <p className="text-muted-foreground leading-relaxed">
                  To submit a judgment for evaluation:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>You must be the legal judgment holder</li>
                  <li>You must be at least 18 years old</li>
                  <li>You must provide truthful, complete information</li>
                  <li>You must have the legal authority to assign the judgment</li>
                  <li>You may submit judgments from any U.S. state</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  We reserve the right to accept or reject any judgment at our sole discretion.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">5. Assignment of Judgment</h2>
                <p className="text-muted-foreground leading-relaxed">
                  A judgment becomes our property only after:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>You sign the Assignment of Judgment and Purchase/Assignment Agreement</li>
                  <li>The document is notarized</li>
                  <li>We file the Acknowledgment of Assignment with the correct court</li>
                  <li>The court records our assignment</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4">Once assigned:</p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>The transfer is irrevocable and without recourse</li>
                  <li>All rights, title, and interest pass to us</li>
                  <li>You relinquish all authority to collect</li>
                  <li>We gain sole authority to enforce, settle, compromise, or pursue the judgment</li>
                  <li>You may not interfere with enforcement</li>
                  <li>Any payments you receive after assignment must be forwarded to us</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  Assignments are valid in every state, subject to that state's assignment laws.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">6. No Legal Representation</h2>
                <p className="text-muted-foreground leading-relaxed">We do not provide:</p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Legal advice</li>
                  <li>Legal representation</li>
                  <li>Attorney-client services</li>
                  <li>Court strategy advice</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4 font-semibold">
                  You are not our "client." You are simply a party assigning or selling a judgment.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">7. Multi-State Compliance and Procedures</h2>
                <p className="text-muted-foreground leading-relaxed">We follow:</p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>The enforcement rules of the awarding state</li>
                  <li>Federal Rule of Civil Procedure 5.2 (privacy)</li>
                  <li>State privacy and data regulations</li>
                  <li>Civil enforcement statutes</li>
                  <li>Sheriff/constable policies</li>
                  <li>Garnishment and exemption laws specific to each state</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4">You acknowledge:</p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Each state handles judgment enforcement differently</li>
                  <li>Timelines, costs, and procedures vary</li>
                  <li>We cannot guarantee any enforcement action will succeed</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">8. Payments to Former Judgment Holders</h2>
                <p className="text-muted-foreground leading-relaxed">
                  If your agreement states you will be paid from proceeds collected:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Payments occur only after funds clear</li>
                  <li>Court fees, sheriff fees, banking fees, skip-trace costs, and enforcement expenses are deducted first</li>
                  <li>Payments are calculated per your Assignment/Purchase Agreement</li>
                  <li>We do not guarantee collection or the amount of proceeds</li>
                  <li>We do not pay advances</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">9. Debtor Payment Portal</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Debtors accessing the system agree to:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Provide accurate information</li>
                  <li>Make payments in full and on time</li>
                  <li>Understand that partial payments do not guarantee release unless the full judgment balance, interest, and costs are satisfied</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  Returned payments, bank fees, and processing failures may incur additional charges as permitted by law.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">10. Prohibited Conduct</h2>
                <p className="text-muted-foreground leading-relaxed">Users may not:</p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>Submit fraudulent judgments</li>
                  <li>Forge court documents</li>
                  <li>Submit information they know is inaccurate</li>
                  <li>Access or attempt to access debtor data unlawfully</li>
                  <li>Interfere with the portal or website</li>
                  <li>Misuse assigned documents</li>
                  <li>Initiate legal action in our name</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  We may suspend or terminate accounts for violations.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">11. Data Practices</h2>
                <p className="text-muted-foreground leading-relaxed">Your usage is governed by:</p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li><Link to="/legal/privacy-policy" className="text-primary hover:underline">Privacy Policy</Link></li>
                  <li><Link to="/legal/cookie-policy" className="text-primary hover:underline">Cookie Policy</Link></li>
                  <li><Link to="/legal/dpa" className="text-primary hover:underline">Data Processing Addendum</Link></li>
                  <li>Internal Data Handling & SOPs (internal only)</li>
                  <li><Link to="/legal/compliance" className="text-primary hover:underline">Regulatory Compliance Page</Link></li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4">You agree:</p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>To never misuse debtor information</li>
                  <li>To never attempt to access restricted systems</li>
                  <li>That we process data as required for enforcement and legal compliance</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">12. No Guarantee of Outcome</h2>
                <p className="text-muted-foreground leading-relaxed">We make no promises regarding:</p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>How much will be collected</li>
                  <li>How long enforcement will take</li>
                  <li>Whether a debtor will have assets</li>
                  <li>Whether court orders will be issued</li>
                  <li>Sheriff/constable execution success</li>
                  <li>Employer or bank compliance</li>
                  <li>Accuracy of third-party data</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">13. Limitation of Liability</h2>
                <p className="text-muted-foreground leading-relaxed font-semibold">
                  To the fullest extent permitted by law:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
                  <li>We are not liable for indirect, incidental, special, exemplary, or consequential damages</li>
                  <li>We are not liable for court errors, sheriff delays, filing rejections, or garnishment failures</li>
                  <li>We are not liable for losses caused by debtor insolvency, bankruptcy, or exemptions</li>
                  <li>Your exclusive remedy is limited to the amount you were contractually entitled to under your Assignment Agreement</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">14. Governing Law & Jurisdiction</h2>
                
                <h3 className="text-xl font-semibold text-foreground mb-3 mt-4">Contracts</h3>
                <p className="text-muted-foreground leading-relaxed">
                  All contracts, including these Terms of Service, are governed by the laws of the:
                </p>
                <p className="text-muted-foreground leading-relaxed mt-2 font-semibold">
                  State of Michigan
                </p>

                <h3 className="text-xl font-semibold text-foreground mb-3 mt-6">Enforcement</h3>
                <p className="text-muted-foreground leading-relaxed">
                  Judgment enforcement is governed by the laws of the state where the judgment originated.
                </p>

                <h3 className="text-xl font-semibold text-foreground mb-3 mt-6">Venue</h3>
                <p className="text-muted-foreground leading-relaxed">
                  Any disputes arising from the contract, not the underlying judgment, must be litigated exclusively in:
                </p>
                <p className="text-muted-foreground leading-relaxed mt-2 font-semibold">
                  Michigan courts (state or federal).
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">15. Modifications</h2>
                <p className="text-muted-foreground leading-relaxed">
                  We may update these Terms at any time. Continued use of the site constitutes acceptance of updated terms.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-foreground mb-4">16. Contact</h2>
                <div className="bg-muted p-4 rounded-lg">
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
