import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { CheckCircle2, DollarSign, Phone, Mail, AlertCircle } from "lucide-react";
import { Link } from "react-router-dom";
import Footer from "@/components/Footer";
import { useTracking } from "@/hooks/useTracking";
import { Navigation } from "@/components/Navigation";

const LenderJudgmentRecovery = () => {
  useTracking("industry_landing", "lenders");
  
  const painPoints = [
    "Borrowers defaulted, and judgments remain unpaid.",
    "Internal collections team overloaded or unequipped for legal enforcement.",
    "Multi-judgment portfolios scattered across different states.",
    "High cost and administrative burden of filing garnishments or levies.",
    "Limited visibility into recovery progress."
  ];

  const caseExamples = [
    {
      type: "Credit Union",
      amount: "$64,000 Portfolio",
      result: "70% recovered within 10 months through systematic garnishment program.",
      details: "Multi-Judgment Portfolio"
    },
    {
      type: "Auto Lender",
      amount: "$22,500",
      result: "Bank levy enforced; full recovery in 90 days, including interest and costs.",
      details: "Single Case"
    }
  ];

  const faqs = [
    {
      q: "Do you handle consumer and commercial judgments?",
      a: "Yes — both individual borrowers and business debts."
    },
    {
      q: "Are your methods FDCPA-compliant?",
      a: "Yes, fully compliant across all serviced states."
    },
    {
      q: "Can you work directly with our collections department?",
      a: "Absolutely — we integrate smoothly with internal teams."
    },
    {
      q: "Do you provide recovery analytics?",
      a: "Yes — real-time dashboards and periodic reports are included."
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
              <DollarSign className="w-4 h-4 mr-2" />
              Lender & Financial Institution Specialists
            </Badge>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 text-foreground">
              Judgment Enforcement for Lenders and Financial Institutions.
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              We help banks, credit unions, and lenders recover loan and credit judgments — quickly, legally, and without upfront cost.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" className="text-lg" asChild data-cta-id="cta_hero_lenders_submit">
                <Link to="/submit-your-case">Streamline Your Enforcement Process</Link>
              </Button>
              <Button size="lg" variant="outline" className="text-lg" asChild data-cta-id="cta_hero_lenders_calculator">
                <Link to="/calculator">Calculate Recovery Potential</Link>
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
                <div className="text-3xl font-bold text-primary">FDCPA</div>
                <div className="text-sm text-muted-foreground">Compliant</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-primary">5 States</div>
                <div className="text-sm text-muted-foreground">Coverage Area</div>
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
              Common Lending Institution Challenges We Solve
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
              How We Support Financial Institutions
            </h2>
            <div className="grid md:grid-cols-2 gap-8 mb-12">
              <Card>
                <CardContent className="pt-6">
                  <h3 className="text-xl font-bold mb-4 text-foreground">End-to-End Enforcement</h3>
                  <ul className="space-y-3">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Comprehensive asset location services</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Employer verification and wage garnishments</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Bank account levies and seizures</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Property lien placement and monitoring</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Multi-state portfolio management</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <h3 className="text-xl font-bold mb-4 text-foreground">Compliance & Reporting</h3>
                  <ul className="space-y-3">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Full FDCPA compliance across all states</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Secure reporting portals with real-time data</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Performance dashboards and analytics</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Integration with internal collections systems</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Remittance tracking and reconciliation</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </div>
            <div className="text-center">
              <p className="text-lg text-muted-foreground mb-6">
                Great Lakes Recovery Solutions acts as your outsourced enforcement department. We manage the end-to-end process — asset location, employer verification, garnishment filings, lien placement, and remittance tracking. All work is compliant with FDCPA and state-specific lending laws. We provide secure reporting portals and performance dashboards for portfolio oversight.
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
              Real Financial Institution Success Stories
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
                      <DollarSign className="w-8 h-8 text-primary/30" />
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
            What Financial Institutions Say
          </h2>
          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            <Card>
              <CardContent className="pt-6">
                <div className="mb-4">
                  <div className="text-accent text-2xl mb-2">★★★★★</div>
                  <p className="text-foreground italic">
                    "They handle our multi-state judgments seamlessly. Compliance is never an issue, and recovery rates exceed expectations."
                  </p>
                </div>
                <div className="text-sm text-muted-foreground">
                  — Collections Director, Community Credit Union, Indianapolis, IN
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="mb-4">
                  <div className="text-accent text-2xl mb-2">★★★★★</div>
                  <p className="text-foreground italic">
                    "Professional service with transparent reporting. They've become our go-to enforcement partner for all loan judgments."
                  </p>
                </div>
                <div className="text-sm text-muted-foreground">
                  — VP of Collections, Regional Bank, Chicago, IL
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="mb-4">
                  <div className="text-accent text-2xl mb-2">★★★★★</div>
                  <p className="text-foreground italic">
                    "Excellent integration with our systems. Real-time reporting helps us track every judgment efficiently."
                  </p>
                </div>
                <div className="text-sm text-muted-foreground">
                  — Recovery Manager, Auto Finance Company, Detroit, MI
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
            Streamline Your Judgment Enforcement — Partner With Us Today
          </h2>
          <p className="text-xl mb-8 text-primary-foreground/90 max-w-2xl mx-auto">
            No upfront fees. FDCPA-compliant enforcement. Real-time reporting dashboards. Let's maximize your portfolio recovery.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
            <Button size="lg" variant="secondary" className="text-lg" asChild data-cta-id="cta_footer_lenders_partner">
              <Link to="/submit-your-case">Schedule Partnership Discussion</Link>
            </Button>
            <Button size="lg" variant="outline" className="text-lg border-primary-foreground text-primary-foreground hover:bg-primary-foreground hover:text-primary" data-cta-id="cta_footer_lenders_call">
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
            <h3 className="text-xl font-bold mb-6 text-foreground">Multi-State Lending Coverage</h3>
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

export default LenderJudgmentRecovery;
