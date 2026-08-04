import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, MapPin, Phone, Mail } from "lucide-react";
import { Link } from "react-router-dom";
import Footer from "@/components/Footer";
import { useTracking } from "@/hooks/useTracking";
import { Navigation } from "@/components/Navigation";
import CalculatorWidget from "@/components/CalculatorWidget";
import GeographicTrustIndicator from "@/components/GeographicTrustIndicator";
import UrgencyBadge from "@/components/UrgencyBadge";
import ExitIntentPopup from "@/components/ExitIntentPopup";

const IndianaJudgmentRecovery = () => {
  useTracking("state_landing", "indiana");
  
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
              Indiana Judgment Recovery Specialists
            </Badge>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 text-foreground">
              Indiana Judgment Recovery — Collect What You're Owed
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              Expert judgment enforcement for Indiana creditors, landlords, and businesses. From Indianapolis to Fort Wayne, we recover your money with no upfront costs.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" className="text-lg" asChild data-cta-id="cta_hero_indiana_submit">
                <Link to="/submit-your-case">Get Your Free Indiana Case Evaluation</Link>
              </Button>
              <Button size="lg" variant="outline" className="text-lg" asChild data-cta-id="cta_hero_indiana_calculator">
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
              <UrgencyBadge type="active-cases" state="Indiana" />
              <UrgencyBadge type="last-collection" state="Indiana" />
            </div>
          </div>
        </div>
      </section>

      {/* Geographic Trust Indicator */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <GeographicTrustIndicator 
              state="IN"
              counties={["Marion", "Lake", "Allen", "Hamilton", "St. Joseph", "Vanderburgh"]}
              courts={["Marion Superior Court", "Allen Superior Court", "Lake Superior Court"]}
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
                Calculate Your Indiana Judgment Interest
              </h2>
              <p className="text-lg text-muted-foreground">
                See exactly how much you're owed with accrued interest.
              </p>
            </div>
            <CalculatorWidget compact={true} />
          </div>
        </div>
      </section>

      {/* Indiana-Specific Coverage */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold mb-8 text-center text-foreground">
              Comprehensive Indiana Judgment Enforcement
            </h2>
            <div className="grid md:grid-cols-2 gap-8 mb-12">
              <Card>
                <CardContent className="pt-6">
                  <h3 className="text-xl font-bold mb-4 text-foreground">Major Indiana Markets</h3>
                  <ul className="space-y-2">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Indianapolis &amp; Marion County</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Fort Wayne &amp; Allen County</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Evansville &amp; Vanderburgh County</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>South Bend &amp; St. Joseph County</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Bloomington &amp; Monroe County</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <h3 className="text-xl font-bold mb-4 text-foreground">Indiana Enforcement Methods</h3>
                  <ul className="space-y-2">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Wage Garnishment (Indiana Trial Rule 69)</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Bank Account Levies</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Real Property Liens</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Proceedings Supplemental</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Negotiated Payment Plans</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Indiana Testimonials */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold mb-12 text-center text-foreground">
            What Indiana Clients Say
          </h2>
          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            <Card>
              <CardContent className="pt-6">
                <div className="mb-4">
                  <div className="text-accent text-2xl mb-2">★★★★★</div>
                  <p className="text-foreground italic">
                    "Debtor couldn't pay lump sum but set up payments online. I got every dollar."
                  </p>
                </div>
                <div className="text-sm text-muted-foreground">
                  — Karen S., Medical Office, Bloomington, IN
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="mb-4">
                  <div className="text-accent text-2xl mb-2">★★★★★</div>
                  <p className="text-foreground italic">
                    "Professional and knowledgeable about Indiana judgment law. Recovered a judgment I thought was lost."
                  </p>
                </div>
                <div className="text-sm text-muted-foreground">
                  — David L., Small Business Owner, Indianapolis, IN
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="mb-4">
                  <div className="text-accent text-2xl mb-2">★★★★★</div>
                  <p className="text-foreground italic">
                    "They handled everything from asset discovery to garnishment. True experts in Indiana collections."
                  </p>
                </div>
                <div className="text-sm text-muted-foreground">
                  — Jennifer W., Property Manager, Fort Wayne, IN
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Why Choose Us for Indiana */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold mb-12 text-center text-foreground">
              Why Indiana Creditors Trust Us
            </h2>
            <div className="grid md:grid-cols-2 gap-8">
              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <h3 className="font-bold text-lg mb-2 text-foreground">Indiana Trial Rule Expertise</h3>
                  <p className="text-muted-foreground">
                    We navigate Indiana's unique court procedures for maximum enforcement efficiency.
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <h3 className="font-bold text-lg mb-2 text-foreground">Zero Risk for You</h3>
                  <p className="text-muted-foreground">
                    No upfront fees. No hidden costs. You only pay when we collect.
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <h3 className="font-bold text-lg mb-2 text-foreground">Statewide Asset Discovery</h3>
                  <p className="text-muted-foreground">
                    We locate Indiana employment, banking, and property records across all 92 counties.
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <h3 className="font-bold text-lg mb-2 text-foreground">Quick Turnaround</h3>
                  <p className="text-muted-foreground">
                    Most Indiana judgments see initial recovery within 60-120 days.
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
            Ready to Recover Your Indiana Judgment?
          </h2>
          <p className="text-xl mb-8 text-primary-foreground/90 max-w-2xl mx-auto">
            Get your free case evaluation today. No upfront costs, no hidden fees — just results.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
            <Button size="lg" variant="secondary" className="text-lg" asChild data-cta-id="cta_footer_indiana_submit">
              <Link to="/submit-your-case">Submit Your Indiana Case</Link>
            </Button>
            <Button size="lg" variant="outline" className="text-lg border-primary-foreground text-primary-foreground hover:bg-primary-foreground hover:text-primary" data-cta-id="cta_footer_indiana_call">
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

export default IndianaJudgmentRecovery;
