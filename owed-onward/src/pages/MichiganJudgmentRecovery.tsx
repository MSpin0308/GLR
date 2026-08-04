import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, MapPin, Phone, Mail } from "lucide-react";
import { Link } from "react-router-dom";
import Footer from "@/components/Footer";
import { useTracking } from "@/hooks/useTracking";
import { Navigation } from "@/components/Navigation";
import UrgencyBadge from "@/components/UrgencyBadge";
import ExitIntentPopup from "@/components/ExitIntentPopup";
import CalculatorWidget from "@/components/CalculatorWidget";
import GeographicTrustIndicator from "@/components/GeographicTrustIndicator";

const MichiganJudgmentRecovery = () => {
  useTracking("state_landing", "michigan");
  
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <ExitIntentPopup />

      {/* Hero Section */}
      <section className="py-20 bg-gradient-to-b from-primary/5 to-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto text-center">
            <Badge className="mb-4" variant="secondary">
              <MapPin className="w-4 h-4 mr-2" />
              Michigan Judgment Recovery Specialists
            </Badge>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 text-foreground">
              Michigan Judgment Recovery — Turn Your Court Victory Into Cash
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              Serving creditors, landlords, and small businesses across Michigan with no upfront costs and expert asset discovery. From Detroit to Grand Rapids, we enforce your judgments and recover your money.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" className="text-lg" asChild data-cta-id="cta_hero_michigan_submit">
                <Link to="/submit-your-case">Get Your Free Michigan Case Evaluation</Link>
              </Button>
              <Button size="lg" variant="outline" className="text-lg" asChild data-cta-id="cta_hero_michigan_calculator">
                <Link to="/calculator">Calculate What You're Owed</Link>
              </Button>
            </div>
            <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-8">
              <div>
                <div className="text-3xl font-bold text-primary">82%</div>
                <div className="text-sm text-muted-foreground">Success Rate</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-primary">$2.8M+</div>
                <div className="text-sm text-muted-foreground">Recovered</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-primary">1,200+</div>
                <div className="text-sm text-muted-foreground">Cases Handled</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-primary">60-120</div>
                <div className="text-sm text-muted-foreground">Days Average</div>
              </div>
            </div>
            
            {/* Urgency Badges */}
            <div className="flex flex-wrap gap-3 justify-center mt-8">
              <UrgencyBadge type="active-cases" state="Michigan" />
              <UrgencyBadge type="last-collection" state="Michigan" />
            </div>
          </div>
        </div>
      </section>

      {/* Geographic Trust Indicator */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <GeographicTrustIndicator 
              state="MI"
              counties={["Wayne", "Oakland", "Macomb", "Kent", "Genesee", "Washtenaw", "Ingham"]}
              courts={["Wayne County Circuit Court", "Oakland County Circuit Court", "36th District Court"]}
            />
          </div>
        </div>
      </section>

      {/* Calculator Widget */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold mb-4 text-foreground">
                Calculate Your Michigan Judgment Interest
              </h2>
              <p className="text-lg text-muted-foreground">
                See exactly how much you're owed with accrued interest.
              </p>
            </div>
            <CalculatorWidget compact={true} />
          </div>
        </div>
      </section>

      {/* Michigan-Specific Coverage */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold mb-8 text-center text-foreground">
              Comprehensive Michigan Judgment Enforcement
            </h2>
            <div className="grid md:grid-cols-2 gap-8 mb-12">
              <Card>
                <CardContent className="pt-6">
                  <h3 className="text-xl font-bold mb-4 text-foreground">Major Metro Areas</h3>
                  <ul className="space-y-2">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Detroit &amp; Wayne County</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Grand Rapids &amp; Kent County</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Lansing &amp; Ingham County</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Ann Arbor &amp; Washtenaw County</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Flint &amp; Genesee County</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <h3 className="text-xl font-bold mb-4 text-foreground">Michigan Enforcement Tools</h3>
                  <ul className="space-y-2">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Wage Garnishment (Michigan Court Rules)</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Bank Account Levies</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Property Liens (Real Estate &amp; Vehicles)</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Debtor Examinations</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Payment Plan Agreements</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Michigan Testimonials */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold mb-12 text-center text-foreground">
            What Michigan Clients Say
          </h2>
          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            <Card>
              <CardContent className="pt-6">
                <div className="mb-4">
                  <div className="text-accent text-2xl mb-2">★★★★★</div>
                  <p className="text-foreground italic">
                    "Finally, a recovery service that doesn't charge a dime upfront. They collected on two old judgments we'd written off."
                  </p>
                </div>
                <div className="text-sm text-muted-foreground">
                  — John D., Small Business Owner, Grand Rapids, MI
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="mb-4">
                  <div className="text-accent text-2xl mb-2">★★★★★</div>
                  <p className="text-foreground italic">
                    "They found an employer I didn't even know the debtor had. Got me paid in full."
                  </p>
                </div>
                <div className="text-sm text-muted-foreground">
                  — Mark T., Contractor, Lansing, MI
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="mb-4">
                  <div className="text-accent text-2xl mb-2">★★★★★</div>
                  <p className="text-foreground italic">
                    "Professional service that understands Michigan court procedures. Highly recommend for any creditor."
                  </p>
                </div>
                <div className="text-sm text-muted-foreground">
                  — Rachel M., Property Manager, Detroit, MI
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Why Choose Us for Michigan */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold mb-12 text-center text-foreground">
              Why Michigan Creditors Choose Us
            </h2>
            <div className="grid md:grid-cols-2 gap-8">
              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <h3 className="font-bold text-lg mb-2 text-foreground">Michigan Court Expertise</h3>
                  <p className="text-muted-foreground">
                    We know Michigan judgment law inside and out — from circuit court orders to district court judgments.
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <h3 className="font-bold text-lg mb-2 text-foreground">No Upfront Costs</h3>
                  <p className="text-muted-foreground">
                    100% contingency-based. You only pay when we successfully recover funds.
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <h3 className="font-bold text-lg mb-2 text-foreground">Advanced Asset Discovery</h3>
                  <p className="text-muted-foreground">
                    We locate Michigan employment records, bank accounts, real estate, and vehicle titles.
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <h3 className="font-bold text-lg mb-2 text-foreground">Fast Results</h3>
                  <p className="text-muted-foreground">
                    Most Michigan cases see first payment within 60-120 days of enforcement.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section id="contact" className="py-20 bg-primary text-primary-foreground">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">
            Ready to Recover Your Michigan Judgment?
          </h2>
          <p className="text-xl mb-8 text-primary-foreground/90 max-w-2xl mx-auto">
            Get your free case evaluation today. No upfront costs, no hidden fees — just results.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
            <Button size="lg" variant="secondary" className="text-lg" asChild data-cta-id="cta_footer_michigan_submit">
              <Link to="/submit-your-case">Submit Your Michigan Case</Link>
            </Button>
            <Button size="lg" variant="outline" className="text-lg border-primary-foreground text-primary-foreground hover:bg-primary-foreground hover:text-primary" data-cta-id="cta_footer_michigan_call">
              <Phone className="w-5 h-5 mr-2" />
              Call (555) 555-5555
            </Button>
          </div>
          <div className="flex flex-col sm:flex-row gap-6 justify-center text-sm text-primary-foreground/90">
            <div className="flex items-center justify-center gap-2">
              <Mail className="w-4 h-4" />
              <span>contact@judgmentrecoveryservices.com</span>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default MichiganJudgmentRecovery;
