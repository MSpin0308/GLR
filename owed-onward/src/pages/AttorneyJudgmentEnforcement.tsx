import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { CheckCircle2, Briefcase, Phone, Mail, AlertCircle } from "lucide-react";
import { Link } from "react-router-dom";
import Footer from "@/components/Footer";
import { useTracking } from "@/hooks/useTracking";
import { Navigation } from "@/components/Navigation";

const AttorneyJudgmentEnforcement = () => {
  useTracking("industry_landing", "attorneys");
  
  const painPoints = [
    "Clients expect results after winning, but enforcement isn't profitable.",
    "Internal staff lack time to pursue post-judgment remedies.",
    "Managing garnishments and levies strains firm resources.",
    "Don't want to refer clients to traditional collection agencies.",
    "Need a transparent, compliant recovery partner."
  ];

  const caseExamples = [
    {
      type: "Law Firm Partner",
      amount: "$85,000 Total",
      result: "Portfolio enforcement achieved 72% recovery within six months.",
      details: "15 Judgments"
    },
    {
      type: "Solo Attorney",
      amount: "$12,500",
      result: "Full balance recovered via wage garnishment; client retained with glowing feedback.",
      details: "Client Judgment"
    }
  ];

  const faqs = [
    {
      q: "Do you pay referral fees?",
      a: "Yes — structured under compliant referral agreements."
    },
    {
      q: "Can we retain branding control?",
      a: "Yes, white-label options allow full firm branding."
    },
    {
      q: "How often do you provide updates?",
      a: "Every 30 days or by API integration for larger firms."
    },
    {
      q: "Can you handle multi-state enforcement?",
      a: "Yes — MI, IN, IL, WI, and MN."
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navigation />

      {/* Hero Section */}
      <section className="py-20 bg-gradient-to-b from-primary/5 to-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto text-center">
            <Badge className="mb-4" variant="secondary">
              <Briefcase className="w-4 h-4 mr-2" />
              Law Firm Partnership Specialists
            </Badge>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 text-foreground">
              Judgment Enforcement Partnership for Law Firms.
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              Focus on winning cases — we'll handle the enforcement. Partner with a trusted post-judgment specialist to recover client funds faster.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" className="text-lg" asChild data-cta-id="cta_hero_attorneys_partner">
                <Link to="/submit-your-case">Partner With Great Lakes Recovery Solutions</Link>
              </Button>
              <Button size="lg" variant="outline" className="text-lg" asChild data-cta-id="cta_hero_attorneys_calculator">
                <Link to="/calculator">Calculate Interest & Recovery</Link>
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
                <div className="text-3xl font-bold text-primary">White-Label</div>
                <div className="text-sm text-muted-foreground">Options Available</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-primary">5 States</div>
                <div className="text-sm text-muted-foreground">Multi-State Coverage</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pain Points Section */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold mb-12 text-center text-foreground">
              Common Law Firm Challenges We Solve
            </h2>
            <div className="grid md:grid-cols-2 gap-6">
              {painPoints.map((point, index) => (
                <Card key={index} className="border-l-4 border-l-primary">
                  <CardContent className="pt-6">
                    <div className="flex gap-4">
                      <AlertCircle className="w-6 h-6 text-primary shrink-0 mt-1" />
                      <p className="text-foreground font-medium">{point}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How We Help Section */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold mb-8 text-center text-foreground">
              How We Support Your Law Firm
            </h2>
            <div className="grid md:grid-cols-2 gap-8 mb-12">
              <Card>
                <CardContent className="pt-6">
                  <h3 className="text-xl font-bold mb-4 text-foreground">Seamless Integration</h3>
                  <ul className="space-y-3">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Operate as extension of your firm</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>You remain attorney of record if desired</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Handle all enforcement filings and procedures</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Comprehensive asset discovery across 5 states</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>API integration for larger firms</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <h3 className="text-xl font-bold mb-4 text-foreground">Partnership Options</h3>
                  <ul className="space-y-3">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Compliant referral fee agreements</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>White-label branding available</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>30-day status updates or real-time integration</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Client communication standards maintained</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Volume discounts for portfolio work</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </div>
            <div className="text-center">
              <p className="text-lg text-muted-foreground mb-6">
                We operate as an extension of your firm — discreet, professional, and results-driven. You remain the attorney of record if desired, while we handle all enforcement filings, asset discovery, and recovery tracking. Our system integrates seamlessly with firm workflows and client communication standards.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Case Examples Section */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold mb-12 text-center text-foreground">
              Real Law Firm Partnership Success Stories
            </h2>
            <div className="grid md:grid-cols-2 gap-8">
              {caseExamples.map((example, index) => (
                <Card key={index} className="border-t-4 border-t-accent">
                  <CardContent className="pt-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <Badge variant="secondary" className="mb-2">{example.type}</Badge>
                        <div className="text-sm text-muted-foreground mb-1">{example.details}</div>
                        <div className="text-2xl font-bold text-primary">{example.amount}</div>
                      </div>
                      <Briefcase className="w-8 h-8 text-primary/30" />
                    </div>
                    <p className="text-foreground">{example.result}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold mb-12 text-center text-foreground">
            What Attorneys Say About Us
          </h2>
          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            <Card>
              <CardContent className="pt-6">
                <div className="mb-4">
                  <div className="text-accent text-2xl mb-2">★★★★★</div>
                  <p className="text-foreground italic">
                    "Transparent, easy to reach, and always updated me monthly. Highly recommend for any firm needing judgment enforcement."
                  </p>
                </div>
                <div className="text-sm text-muted-foreground">
                  — Lisa R., Attorney, Milwaukee, WI
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="mb-4">
                  <div className="text-accent text-2xl mb-2">★★★★★</div>
                  <p className="text-foreground italic">
                    "They saved me 20+ hours per case. Professional service that keeps my clients satisfied and judgments enforced."
                  </p>
                </div>
                <div className="text-sm text-muted-foreground">
                  — Thomas M., Law Firm Partner, Chicago, IL
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="mb-4">
                  <div className="text-accent text-2xl mb-2">★★★★★</div>
                  <p className="text-foreground italic">
                    "Perfect referral partner. They handle everything professionally and keep me updated on every case."
                  </p>
                </div>
                <div className="text-sm text-muted-foreground">
                  — Jennifer K., Solo Practitioner, Indianapolis, IN
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto">
            <h2 className="text-3xl font-bold mb-12 text-center text-foreground">
              Frequently Asked Questions
            </h2>
            <Accordion type="single" collapsible className="space-y-4">
              {faqs.map((faq, index) => (
                <AccordionItem key={index} value={`faq-${index}`} className="border rounded-lg px-4">
                  <AccordionTrigger className="text-left hover:no-underline">
                    <span className="font-semibold text-foreground">{faq.q}</span>
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    {faq.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section id="contact" className="py-20 bg-primary text-primary-foreground">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">
            Partner With Great Lakes Recovery Solutions — Let's Recover What Your Clients Won
          </h2>
          <p className="text-xl mb-8 text-primary-foreground/90 max-w-2xl mx-auto">
            Referral or white-label partnerships available. Transparent reporting, professional enforcement, and proven results.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
            <Button size="lg" variant="secondary" className="text-lg" asChild data-cta-id="cta_footer_attorneys_partner">
              <Link to="/submit-your-case">Discuss Partnership Options</Link>
            </Button>
            <Button size="lg" variant="outline" className="text-lg border-primary-foreground text-primary-foreground hover:bg-primary-foreground hover:text-primary" data-cta-id="cta_footer_attorneys_call">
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

      {/* States Coverage */}
      <section className="py-12 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto text-center">
            <h3 className="text-xl font-bold mb-6 text-foreground">Multi-State Enforcement Coverage</h3>
            <div className="flex flex-wrap justify-center gap-4">
              <Link to="/michigan-judgment-recovery">
                <Badge variant="outline" className="text-lg py-2 px-4 hover:bg-primary hover:text-primary-foreground transition-colors cursor-pointer">
                  Michigan
                </Badge>
              </Link>
              <Link to="/indiana-judgment-recovery">
                <Badge variant="outline" className="text-lg py-2 px-4 hover:bg-primary hover:text-primary-foreground transition-colors cursor-pointer">
                  Indiana
                </Badge>
              </Link>
              <Link to="/illinois-judgment-recovery">
                <Badge variant="outline" className="text-lg py-2 px-4 hover:bg-primary hover:text-primary-foreground transition-colors cursor-pointer">
                  Illinois
                </Badge>
              </Link>
              <Link to="/wisconsin-judgment-recovery">
                <Badge variant="outline" className="text-lg py-2 px-4 hover:bg-primary hover:text-primary-foreground transition-colors cursor-pointer">
                  Wisconsin
                </Badge>
              </Link>
              <Link to="/minnesota-judgment-recovery">
                <Badge variant="outline" className="text-lg py-2 px-4 hover:bg-primary hover:text-primary-foreground transition-colors cursor-pointer">
                  Minnesota
                </Badge>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default AttorneyJudgmentEnforcement;
