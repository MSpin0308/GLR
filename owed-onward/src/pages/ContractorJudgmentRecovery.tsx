import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { CheckCircle2, Wrench, Phone, Mail, AlertCircle } from "lucide-react";
import { Link } from "react-router-dom";
import Footer from "@/components/Footer";
import { useTracking } from "@/hooks/useTracking";
import { Navigation } from "@/components/Navigation";
import CalculatorWidget from "@/components/CalculatorWidget";

const ContractorJudgmentRecovery = () => {
  useTracking("industry_landing", "contractors");
  
  const painPoints = [
    "Completed the project, client refused to pay.",
    "Won your court case, but still no payment.",
    "Don't know how to file liens or garnishments.",
    "Too busy running jobs to chase debtors.",
    "Spent time and legal fees only to hit a dead end."
  ];

  const caseExamples = [
    {
      type: "Roofing Contractor",
      amount: "$6,200",
      result: "Property lien filed and satisfied; paid in full within 6 months."
    },
    {
      type: "Plumbing Company",
      amount: "$2,900",
      result: "Located employer, filed wage garnishment; recovered balance in 60 days."
    }
  ];

  const faqs = [
    {
      q: "Can you record property liens for me?",
      a: "Yes, we handle filing and release of all judgment liens."
    },
    {
      q: "Do I need to reopen my case?",
      a: "No, we enforce your existing judgment directly."
    },
    {
      q: "Can I track my recovery progress?",
      a: "Yes — you'll receive regular updates in your client dashboard."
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
              <Wrench className="w-4 h-4 mr-2" />
              Contractor & Tradesperson Specialists
            </Badge>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 text-foreground">
              Finished the Job — Now Get Paid for It.
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              You did the work. We make sure you finally get paid. Our team enforces contractor judgments quickly and legally — with zero upfront cost.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" className="text-lg" asChild data-cta-id="cta_hero_contractors_submit">
                <Link to="/submit-your-case">Start Contractor Recovery Now</Link>
              </Button>
              <Button size="lg" variant="outline" className="text-lg" asChild data-cta-id="cta_hero_contractors_calculator">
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
                <div className="text-3xl font-bold text-primary">High Volume</div>
                <div className="text-sm text-muted-foreground">Contractor Cases</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-primary">60-120</div>
                <div className="text-sm text-muted-foreground">Days Average</div>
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
              Common Contractor Challenges We Solve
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
              How We Recover Your Contractor Judgments
            </h2>
            <div className="grid md:grid-cols-2 gap-8 mb-12">
              <Card>
                <CardContent className="pt-6">
                  <h3 className="text-xl font-bold mb-4 text-foreground">Our Enforcement Process</h3>
                  <ul className="space-y-3">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Locate debtor assets across all 5 states</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>File and record property liens (real estate & vehicles)</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Execute bank account garnishments</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Wage garnishment orders for employed debtors</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Handle all court filings and documentation</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <h3 className="text-xl font-bold mb-4 text-foreground">Stay Focused on Your Work</h3>
                  <ul className="space-y-3">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Zero upfront fees — 100% contingency-based</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>We advance all enforcement costs</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Volume discounts for multiple cases</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Real-time case tracking dashboard</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Regular progress updates guaranteed</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </div>
            <div className="text-center">
              <p className="text-lg text-muted-foreground mb-6">
                We specialize in post-judgment enforcement for trades and construction professionals. Our team locates debtor assets, files property liens, garnishes bank accounts, and enforces wage orders so you get what's owed — without spending another dollar out of pocket.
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
              Real Contractor Success Stories
            </h2>
            <div className="grid md:grid-cols-2 gap-8">
              {caseExamples.map((example, index) => (
                <Card key={index} className="border-t-4 border-t-accent">
                  <CardContent className="pt-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <Badge variant="secondary" className="mb-2">{example.type}</Badge>
                        <div className="text-2xl font-bold text-primary">{example.amount}</div>
                      </div>
                      <Wrench className="w-8 h-8 text-primary/30" />
                    </div>
                    <p className="text-foreground">{example.result}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Calculator Widget */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold mb-4 text-foreground">
                Calculate Your Judgment Interest
              </h2>
              <p className="text-lg text-muted-foreground">
                See how much you're owed — mechanic's liens, unpaid contracts, and more.
              </p>
            </div>
            <CalculatorWidget compact={true} />
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold mb-12 text-center text-foreground">
            What Contractors Say About Us
          </h2>
          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            <Card>
              <CardContent className="pt-6">
                <div className="mb-4">
                  <div className="text-accent text-2xl mb-2">★★★★★</div>
                  <p className="text-foreground italic">
                    "They filed the lien, tracked down the property sale, and got me paid. I couldn't have done this myself."
                  </p>
                </div>
                <div className="text-sm text-muted-foreground">
                  — Tom R., Roofing Contractor, Milwaukee, WI
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="mb-4">
                  <div className="text-accent text-2xl mb-2">★★★★★</div>
                  <p className="text-foreground italic">
                    "Cash flow restored in 90 days. Finally got paid for work I did 2 years ago."
                  </p>
                </div>
                <div className="text-sm text-muted-foreground">
                  — Jason K., HVAC Installer, Indianapolis, IN
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="mb-4">
                  <div className="text-accent text-2xl mb-2">★★★★★</div>
                  <p className="text-foreground italic">
                    "They handled everything while I stayed on the job site. Professional and effective enforcement."
                  </p>
                </div>
                <div className="text-sm text-muted-foreground">
                  — Mike D., General Contractor, Detroit, MI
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
            Recover What You're Owed — No Upfront Cost
          </h2>
          <p className="text-xl mb-8 text-primary-foreground/90 max-w-2xl mx-auto">
            You don't pay unless we collect. Let us handle the enforcement while you focus on your next project.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
            <Button size="lg" variant="secondary" className="text-lg" asChild data-cta-id="cta_footer_contractors_submit">
              <Link to="/submit-your-case">Submit Your Case Now</Link>
            </Button>
            <Button size="lg" variant="outline" className="text-lg border-primary-foreground text-primary-foreground hover:bg-primary-foreground hover:text-primary" data-cta-id="cta_footer_contractors_call">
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
            <h3 className="text-xl font-bold mb-6 text-foreground">We Serve Contractors Across</h3>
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

export default ContractorJudgmentRecovery;
