import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { CheckCircle2, TrendingUp, Phone, Mail, AlertCircle } from "lucide-react";
import { Link } from "react-router-dom";
import Footer from "@/components/Footer";
import { useTracking } from "@/hooks/useTracking";
import { Navigation } from "@/components/Navigation";

export default function JudgmentInvestorRecovery() {
  useTracking("industry_landing", "investors");
  
  const painPoints = [
    "Purchased judgment portfolios but lack enforcement capability.",
    "Need a compliant, transparent partner to handle recoveries.",
    "Tired of unreliable collectors with poor communication.",
    "Multi-state judgments create administrative complexity.",
    "Need scalable, data-driven enforcement tracking."
  ];

  const caseExamples = [
    {
      type: "Private Investor",
      amount: "$120,000 Total",
      result: "76% recovered within 12 months through coordinated enforcement.",
      details: "25 Judgments"
    },
    {
      type: "Portfolio Buyer",
      amount: "$47,000",
      result: "Centralized reporting and payment remittance; 80% collection success.",
      details: "10 Mixed Cases"
    }
  ];

  const faqs = [
    {
      q: "Do you buy judgments too?",
      a: "We primarily enforce, but we partner with judgment buyers for recovery."
    },
    {
      q: "Can I track recoveries by case?",
      a: "Yes, each judgment is itemized in our reporting portal."
    },
    {
      q: "Do you service multi-state portfolios?",
      a: "Yes, we handle all five Midwest states under one contract."
    },
    {
      q: "Do you require exclusivity?",
      a: "No — you can assign cases selectively or by batch."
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
              <TrendingUp className="w-4 h-4 mr-2" />
              Judgment Portfolio Specialists
            </Badge>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 text-foreground">
              Professional Enforcement for Purchased Judgments.
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              You invest in judgments — we make them pay off. Our enforcement platform handles large portfolios with transparent reporting and no upfront fees.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" className="text-lg" asChild data-cta-id="cta_hero_investors_submit">
                <Link to="/submit-your-case">Submit Your Portfolio for Evaluation</Link>
              </Button>
              <Button size="lg" variant="outline" className="text-lg" asChild data-cta-id="cta_hero_investors_calculator">
                <Link to="/calculator">Calculate Portfolio Value</Link>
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
                <div className="text-3xl font-bold text-primary">Scalable</div>
                <div className="text-sm text-muted-foreground">Portfolio Size</div>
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
              Common Judgment Investor Challenges We Solve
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
              How We Maximize Your Portfolio Returns
            </h2>
            <div className="grid md:grid-cols-2 gap-8 mb-12">
              <Card>
                <CardContent className="pt-6">
                  <h3 className="text-xl font-bold mb-4 text-foreground">Enterprise-Grade Enforcement</h3>
                  <ul className="space-y-3">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Comprehensive asset discovery across 5 states</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Coordinated garnishment and levy filings</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Property lien recording and monitoring</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Payment plan negotiation and management</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Multi-state domestication and enforcement</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <h3 className="text-xl font-bold mb-4 text-foreground">Portfolio Management Tools</h3>
                  <ul className="space-y-3">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Real-time reporting dashboard by case</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Itemized recovery tracking and metrics</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>API integration for large portfolios</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Centralized payment remittance</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Volume-based contingency pricing</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </div>
            <div className="text-center">
              <p className="text-lg text-muted-foreground mb-6">
                We provide judgment investors with full-service enforcement support across Michigan, Indiana, Illinois, Wisconsin, and Minnesota. From asset discovery to garnishment filings, we handle the heavy lifting — while providing you with clear metrics, reporting dashboards, and recovery status by case. Whether you own 5 or 500 judgments, our system scales with your portfolio.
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
              Real Investor Portfolio Success Stories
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
                      <TrendingUp className="w-8 h-8 text-primary/30" />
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
            What Judgment Investors Say
          </h2>
          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            <Card>
              <CardContent className="pt-6">
                <div className="mb-4">
                  <div className="text-accent text-2xl mb-2">★★★★★</div>
                  <p className="text-foreground italic">
                    "Professional portfolio management with transparent reporting. They've recovered more than anyone else I've worked with."
                  </p>
                </div>
                <div className="text-sm text-muted-foreground">
                  — James R., Private Investor, Chicago, IL
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="mb-4">
                  <div className="text-accent text-2xl mb-2">★★★★★</div>
                  <p className="text-foreground italic">
                    "Scalable enforcement platform that handles multi-state portfolios seamlessly. Highly recommend for serious investors."
                  </p>
                </div>
                <div className="text-sm text-muted-foreground">
                  — Patricia M., Portfolio Buyer, Milwaukee, WI
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="mb-4">
                  <div className="text-accent text-2xl mb-2">★★★★★</div>
                  <p className="text-foreground italic">
                    "Data-driven reporting and consistent results. They've become my go-to enforcement partner for all Midwest judgments."
                  </p>
                </div>
                <div className="text-sm text-muted-foreground">
                  — Michael T., Judgment Buyer, Detroit, MI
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
            Submit Your Judgment Portfolio for Evaluation
          </h2>
          <p className="text-xl mb-8 text-primary-foreground/90 max-w-2xl mx-auto">
            No upfront fees. Transparent reporting. Scalable enforcement. Let's maximize your portfolio returns.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
            <Button size="lg" variant="secondary" className="text-lg" asChild data-cta-id="cta_footer_investors_submit">
              <Link to="/submit-your-case">Submit Portfolio Now</Link>
            </Button>
            <Button size="lg" variant="outline" className="text-lg border-primary-foreground text-primary-foreground hover:bg-primary-foreground hover:text-primary" data-cta-id="cta_footer_investors_call">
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
            <h3 className="text-xl font-bold mb-6 text-foreground">Multi-State Portfolio Coverage</h3>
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
}