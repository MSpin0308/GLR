import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { 
  Home, 
  Briefcase, 
  Wrench, 
  Heart, 
  Scale, 
  User, 
  TrendingUp, 
  Building2, 
  Landmark,
  CheckCircle2,
  ArrowRight
} from "lucide-react";
import { Link } from "react-router-dom";
import Footer from "@/components/Footer";
import { useTracking } from "@/hooks/useTracking";
import { Navigation } from "@/components/Navigation";

export default function IndustriesWeServe() {
  useTracking("industries_landing", "general");
  const industries = [
    {
      icon: Home,
      title: "Landlords & Property Managers",
      description: "Collect unpaid rent, damages, and eviction judgments.",
      link: "/landlord-judgment-recovery"
    },
    {
      icon: Briefcase,
      title: "Small Business Owners",
      description: "Recover unpaid invoices and customer judgments.",
      link: "/small-business-judgment-recovery"
    },
    {
      icon: Wrench,
      title: "Contractors & Tradespeople",
      description: "Get paid for completed work — liens, garnishments, and more.",
      link: "/contractor-judgment-recovery"
    },
    {
      icon: Heart,
      title: "Medical & Healthcare Providers",
      description: "HIPAA-compliant enforcement for past-due patient balances.",
      link: "/medical-judgment-recovery"
    },
    {
      icon: Scale,
      title: "Law Firms & Attorneys",
      description: "Outsource judgment enforcement or partner for client recovery.",
      link: "/attorney-judgment-enforcement"
    },
    {
      icon: User,
      title: "Individual Creditors",
      description: "Won in court but haven't been paid? We'll help you collect.",
      link: "/individual-judgment-recovery"
    },
    {
      icon: TrendingUp,
      title: "Judgment Investors & Debt Buyers",
      description: "Portfolio enforcement and transparent reporting for investors.",
      link: "/judgment-investor-recovery"
    },
    {
      icon: Building2,
      title: "Lenders & Financial Entities",
      description: "Professional enforcement for banks, lenders, and credit unions.",
      link: "/lender-judgment-recovery"
    },
    {
      icon: Landmark,
      title: "Government & Public Sector",
      description: "Municipal and public agency enforcement for unpaid fines or fees.",
      link: "/government-judgment-recovery"
    }
  ];

  const highlights = [
    "Risk-free recovery — no upfront costs",
    "Average first payment within 60–120 days",
    "Active in five Midwest states",
    "Transparent client dashboard with monthly reporting",
    "Over 1,200+ cases processed and $2.8M+ recovered"
  ];

  const faqs = [
    {
      q: "Do you handle both business and individual judgments?",
      a: "Yes — our process is tailored for both commercial and personal creditors."
    },
    {
      q: "Is your service available outside the Midwest?",
      a: "Currently, we operate in MI, IN, IL, WI, and MN — with expansion planned soon."
    },
    {
      q: "Are there any upfront fees?",
      a: "None. All costs are advanced by us and reimbursed only if recovery succeeds."
    },
    {
      q: "Can you enforce multiple judgments at once?",
      a: "Absolutely. We handle single cases and large portfolios efficiently."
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
              Serving All Industries
            </Badge>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 text-foreground">
              We Help Creditors in Every Industry Turn Court Judgments Into Real Money.
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              Whether you're a landlord, business owner, or public agency — if you've won in court and haven't been paid, we can help.
            </p>
            <Button size="lg" className="text-lg" asChild>
              <Link to="/submit-your-case" data-cta-id="cta_hero_industries_explore">Find Your Industry & Get Started</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Intro Section */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto text-center">
            <p className="text-lg text-muted-foreground leading-relaxed">
              Every industry faces unpaid debts — but after you've won your case, enforcing that judgment can feel impossible. 
              Great Lakes Recovery Solutions specializes exclusively in post-judgment enforcement.
              We locate debtors, uncover hidden assets, and recover funds for clients across Michigan, Indiana, Illinois, Wisconsin, and Minnesota — all with no upfront fees and a contingency-only model.
            </p>
          </div>
        </div>
      </section>

      {/* Industries Grid */}
      <section id="industries" className="py-16 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-3xl font-bold mb-12 text-center text-foreground">
              Choose Your Industry
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {industries.map((industry, index) => {
                const Icon = industry.icon;
                return (
                  <Link key={index} to={industry.link} className="group">
                    <Card className="h-full transition-all duration-300 hover:shadow-lg hover:scale-105 hover:border-primary/50">
                      <CardContent className="pt-6">
                        <div className="flex flex-col items-start gap-4">
                          <div className="p-3 rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-all">
                            <Icon className="w-6 h-6" />
                          </div>
                          <div className="flex-1">
                            <h3 className="text-lg font-bold text-foreground mb-2 group-hover:text-primary transition-colors">
                              {industry.title}
                            </h3>
                            <p className="text-sm text-muted-foreground mb-4">
                              {industry.description}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 text-primary font-semibold text-sm group-hover:gap-3 transition-all">
                            Learn More
                            <ArrowRight className="w-4 h-4" />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Highlight Section */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold mb-8 text-center text-foreground">
              Why Industries Across the Midwest Choose Great Lakes Recovery Solutions
            </h2>
            <div className="grid md:grid-cols-2 gap-6">
              {highlights.map((highlight, index) => (
                <div key={index} className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-primary shrink-0 mt-0.5" />
                  <p className="text-foreground font-medium">{highlight}</p>
                </div>
              ))}
            </div>
            <div className="text-center mt-8">
              <Button size="lg" asChild>
                <Link to="/submit-your-case" data-cta-id="cta_highlights_industries_submit">Get a Free Case Evaluation Today</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto">
            <h2 className="text-3xl font-bold mb-12 text-center text-foreground">
              Common Questions About Our Services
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

      {/* Final CTA Section */}
      <section id="contact" className="py-20 bg-primary text-primary-foreground">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">
            Ready to Recover What You've Already Won?
          </h2>
          <p className="text-xl mb-8 text-primary-foreground/90 max-w-2xl mx-auto">
            Select your industry above or start with a free case review today.
          </p>
          <Button size="lg" variant="secondary" className="text-lg" asChild>
            <Link to="/submit-your-case" data-cta-id="cta_footer_industries_submit">Submit Your Judgment for Free Evaluation</Link>
          </Button>
        </div>
      </section>

      <Footer />
    </div>
  );
}