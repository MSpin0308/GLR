import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { CheckCircle2, Home, Phone, Mail, AlertCircle } from "lucide-react";
import { Link } from "react-router-dom";
import Footer from "@/components/Footer";
import { useTracking } from "@/hooks/useTracking";
import { SEO, organizationSchema, createLegalServiceSchema, createFAQSchema, createBreadcrumbSchema } from "@/components/SEO";
import { Navigation } from "@/components/Navigation";
import heroImage from "/images/industries/landlord-hero.jpg";
import CalculatorWidget from "@/components/CalculatorWidget";

const LandlordJudgmentRecovery = () => {
  useTracking("industry_landing", "landlords");
  const painPoints = [
    "Tenant moved out and disappeared.",
    "Court granted you a judgment, but you've collected $0.",
    "Don't know where the former tenant now lives or works.",
    "Legal costs feel higher than the money owed.",
    "Debtors ignore payment orders without enforcement."
  ];

  const caseExamples = [
    {
      type: "Eviction",
      amount: "$3,100",
      result: "Recovered 100% within 90 days through wage garnishment."
    },
    {
      type: "Property Damage",
      amount: "$2,850",
      result: "Located debtor out of state and collected in 6 months."
    }
  ];

  const faqs = [
    {
      q: "Can you collect from tenants in another state?",
      a: "Yes, we domesticate judgments and enforce nationwide."
    },
    {
      q: "Can I add late fees or court costs?",
      a: "Yes, statutory interest and approved costs are included in recovery."
    },
    {
      q: "Will you contact my former tenant?",
      a: "Only through lawful notice and court-approved methods."
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      <SEO 
        title="Landlord Judgment Recovery | Collect Unpaid Rent & Damages"
        description="Recover unpaid rent and property damage judgments. No upfront fees. We locate former tenants, enforce judgments, and collect what you're owed across 5 Midwest states."
        canonical="/landlord-judgment-recovery"
        schemas={[
          organizationSchema,
          createLegalServiceSchema(
            "/landlord-judgment-recovery",
            "Landlord judgment enforcement and tenant debt recovery",
            "Specialized judgment recovery for landlords and property managers seeking to collect unpaid rent, property damages, and eviction judgments."
          ),
          createFAQSchema(faqs),
          createBreadcrumbSchema([
            { name: "Home", item: "/", position: 1 },
            { name: "Industries", item: "/industries-we-serve", position: 2 },
            { name: "Landlord Judgment Recovery", item: "/landlord-judgment-recovery", position: 3 }
          ])
        ]}
      />
      <Navigation />

      {/* Hero Section */}
      <section className="relative py-20 bg-gradient-to-b from-primary/5 to-background overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <img 
            src={heroImage} 
            alt="" 
            className="w-full h-full object-cover"
          />
        </div>
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            <Badge className="mb-4" variant="secondary">
              <Home className="w-4 h-4 mr-2" />
              Landlord & Property Manager Specialists
            </Badge>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 text-foreground">
              Get Paid for Unpaid Rent and Damages — Fast.
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              If a tenant owes you money after eviction or property damage, we'll enforce your judgment and collect — no upfront fees, no risk.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" className="text-lg" asChild>
                <Link to="/submit-your-case" data-cta-id="cta_hero_landlords_submit">Submit Your Tenant Judgment</Link>
              </Button>
              <Button size="lg" variant="outline" className="text-lg" asChild>
                <Link to="/calculator" data-cta-id="cta_hero_landlords_calculator">Calculate What You're Owed</Link>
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
                <div className="text-sm text-muted-foreground">Tenant Cases</div>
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
              Common Landlord Challenges We Solve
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
              How We Recover Your Tenant Judgments
            </h2>
            <div className="grid md:grid-cols-2 gap-8 mb-12">
              <Card>
                <CardContent className="pt-6">
                  <h3 className="text-xl font-bold mb-4 text-foreground">Our Process</h3>
                  <ul className="space-y-3">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Locate your former tenant across all 5 states</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Trace their current employer and income sources</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>File wage garnishments and bank levies</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Calculate and recover statutory interest</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Handle all filings and legal procedures</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <h3 className="text-xl font-bold mb-4 text-foreground">No Risk to You</h3>
                  <ul className="space-y-3">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>100% contingency-based — no upfront costs</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>We advance all filing and enforcement fees</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>You only pay when we successfully collect</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Track progress 24/7 in your secure portal</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <span>Monthly case status updates guaranteed</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </div>
            <div className="text-center">
              <p className="text-lg text-muted-foreground mb-6">
                Our team manages every filing, interest calculation, and remittance — you only pay when recovery succeeds.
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
              Real Landlord Success Stories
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
                      <Home className="w-8 h-8 text-primary/30" />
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
                See how much you're owed — evictions, property damage, and more.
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
            What Landlords Say About Us
          </h2>
          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            <Card>
              <CardContent className="pt-6">
                <div className="mb-4">
                  <div className="text-accent text-2xl mb-2">★★★★★</div>
                  <p className="text-foreground italic">
                    "They collected on 8 out of 10 eviction cases I'd written off. Worth every penny of the commission."
                  </p>
                </div>
                <div className="text-sm text-muted-foreground">
                  — Property Manager, Chicago, IL
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="mb-4">
                  <div className="text-accent text-2xl mb-2">★★★★★</div>
                  <p className="text-foreground italic">
                    "Finally got paid for damage judgments from 2 years ago. They found tenants who moved out of state."
                  </p>
                </div>
                <div className="text-sm text-muted-foreground">
                  — Landlord, Grand Rapids, MI
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="mb-4">
                  <div className="text-accent text-2xl mb-2">★★★★★</div>
                  <p className="text-foreground italic">
                    "Transparent process, no surprises. They handle everything and keep me updated monthly."
                  </p>
                </div>
                <div className="text-sm text-muted-foreground">
                  — Apartment Complex Owner, Indianapolis, IN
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
            Submit Your Tenant Judgment for Free Review
          </h2>
          <p className="text-xl mb-8 text-primary-foreground/90 max-w-2xl mx-auto">
            No upfront costs. No hidden fees. We only get paid when you get paid. Let's recover what you're owed.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
            <Button size="lg" variant="secondary" className="text-lg" asChild>
              <Link to="/submit-your-case" data-cta-id="cta_footer_landlords_submit">Submit Your Case Now</Link>
            </Button>
            <Button size="lg" variant="outline" className="text-lg border-primary-foreground text-primary-foreground hover:bg-primary-foreground hover:text-primary" asChild>
              <a href="tel:+15555555555" data-cta-id="cta_footer_landlords_call"><Phone className="w-5 h-5 mr-2" />Call (555) 555-5555</a>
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
            <h3 className="text-xl font-bold mb-6 text-foreground">We Serve Landlords Across</h3>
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

export default LandlordJudgmentRecovery;
