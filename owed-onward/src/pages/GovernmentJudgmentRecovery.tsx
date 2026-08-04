import { Helmet } from "react-helmet";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CheckCircle, AlertCircle, Building, FileText, TrendingUp, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { useTracking } from "@/hooks/useTracking";
import { Navigation } from "@/components/Navigation";

export default function GovernmentJudgmentRecovery() {
  useTracking("industry_landing", "government");
  
  const painPoints = [
    "Outstanding court fines, housing fees, or restitution remain unpaid.",
    "Limited staff or budget for post-judgment enforcement.",
    "Traditional collection contracts yield poor results.",
    "Need compliance with municipal and state recovery laws.",
    "Lack of visibility into recovery rates or progress."
  ];

  const caseExamples = [
    {
      title: "County Treasurer's Office – $38,000 in Court Fees",
      description: "68% recovered within 9 months through wage garnishments and payment plans."
    },
    {
      title: "Public Housing Authority – $14,500 in Tenant Judgments",
      description: "Recovered via property liens and voluntary payment agreements."
    }
  ];

  const faqs = [
    {
      question: "Can you work under municipal contracts?",
      answer: "Yes — we operate under vendor or service agreements."
    },
    {
      question: "Do you report collections to the court or agency?",
      answer: "Yes, with full monthly reporting and remittance summaries."
    },
    {
      question: "Are your processes government-compliant?",
      answer: "Absolutely — we follow all state and federal regulations."
    },
    {
      question: "Do you handle restitution or code enforcement cases?",
      answer: "Yes — any valid civil judgment may be enforced."
    }
  ];

  return (
    <>
      <Helmet>
        <title>Government & Public Agency Judgment Recovery | Municipal Enforcement Partner</title>
        <meta 
          name="description" 
          content="Great Lakes Recovery Solutions assists municipalities, counties, and public agencies in enforcing unpaid fines, fees, and court judgments — compliant, efficient, and zero cost until recovered." 
        />
      </Helmet>

      <div className="min-h-screen bg-background">
        {/* Hero Section */}
        <section className="relative py-20 px-4 bg-gradient-to-br from-primary/10 via-background to-background">
          <div className="container mx-auto max-w-6xl">
            <div className="text-center space-y-6">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full text-sm font-medium text-primary mb-4">
                <Building className="h-4 w-4" />
                Government & Public Sector Solutions
              </div>
              <h1 className="text-4xl md:text-6xl font-bold text-foreground leading-tight">
                Judgment Enforcement for Government & Public Agencies.
              </h1>
              <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
                Recover unpaid fines, fees, and court-ordered debts with a trusted enforcement partner — no upfront cost, no added workload for your staff.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
                <Button size="lg" asChild data-cta-id="cta_hero_government_submit">
                  <Link to="/submit-your-case">Request a Municipal Recovery Review</Link>
                </Button>
                <Button size="lg" variant="outline" asChild data-cta-id="cta_hero_government_calculator">
                  <Link to="/calculator">Estimate Recovery Value</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Pain Points Section */}
        <section className="py-16 px-4 bg-muted/50">
          <div className="container mx-auto max-w-6xl">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-foreground mb-4">Common Challenges We Solve</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Public agencies face unique obstacles in recovering unpaid debts — we're here to help.
              </p>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {painPoints.map((point, index) => (
                <Card key={index} className="p-6">
                  <div className="flex gap-4">
                    <AlertCircle className="h-6 w-6 text-destructive flex-shrink-0 mt-1" />
                    <p className="text-foreground">{point}</p>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* How We Help Section */}
        <section className="py-16 px-4">
          <div className="container mx-auto max-w-6xl">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div>
                <h2 className="text-3xl font-bold text-foreground mb-6">How We Help</h2>
                <div className="space-y-4 text-muted-foreground">
                  <p>
                    Great Lakes Recovery Solutions partners with local governments, housing authorities, and public agencies to enforce legally valid judgments and recover outstanding public debts.
                  </p>
                  <p>
                    We handle skip tracing, wage garnishments, and lien enforcement while maintaining full compliance with municipal regulations and privacy requirements.
                  </p>
                  <p className="font-semibold text-foreground">
                    Your agency retains control — we handle the legwork.
                  </p>
                  <p className="text-primary font-semibold">
                    No upfront costs — fees only from successful recoveries.
                  </p>
                </div>
              </div>
              <div className="grid gap-6">
                <Card className="p-6">
                  <Users className="h-8 w-8 text-primary mb-4" />
                  <h3 className="text-xl font-semibold mb-2">Municipal Expertise</h3>
                  <p className="text-muted-foreground">
                    Specialized understanding of government recovery requirements and compliance standards.
                  </p>
                </Card>
                <Card className="p-6">
                  <FileText className="h-8 w-8 text-primary mb-4" />
                  <h3 className="text-xl font-semibold mb-2">Full Transparency</h3>
                  <p className="text-muted-foreground">
                    Detailed reporting and remittance summaries for complete oversight and accountability.
                  </p>
                </Card>
                <Card className="p-6">
                  <TrendingUp className="h-8 w-8 text-primary mb-4" />
                  <h3 className="text-xl font-semibold mb-2">Proven Results</h3>
                  <p className="text-muted-foreground">
                    Track record of successful recoveries for counties, municipalities, and housing authorities.
                  </p>
                </Card>
              </div>
            </div>
          </div>
        </section>

        {/* Case Examples Section */}
        <section className="py-16 px-4 bg-muted/50">
          <div className="container mx-auto max-w-6xl">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-foreground mb-4">Real Recovery Results</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Success stories from public agencies we've served.
              </p>
            </div>
            <div className="grid md:grid-cols-2 gap-8">
              {caseExamples.map((example, index) => (
                <Card key={index} className="p-8">
                  <CheckCircle className="h-8 w-8 text-primary mb-4" />
                  <h3 className="text-xl font-semibold text-foreground mb-3">{example.title}</h3>
                  <p className="text-muted-foreground">{example.description}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonial Section */}
        <section className="py-16 px-4">
          <div className="container mx-auto max-w-4xl">
            <Card className="p-8 md:p-12 bg-primary/5 border-primary/20">
              <div className="text-center space-y-4">
                <div className="flex justify-center mb-4">
                  {[...Array(5)].map((_, i) => (
                    <svg key={i} className="h-6 w-6 text-primary fill-current" viewBox="0 0 20 20">
                      <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z" />
                    </svg>
                  ))}
                </div>
                <blockquote className="text-xl md:text-2xl font-medium text-foreground italic">
                  "Working with Great Lakes Recovery Solutions has allowed us to recover funds we thought were uncollectible. Their compliance expertise and transparent reporting made the partnership seamless."
                </blockquote>
                <p className="text-muted-foreground font-semibold">
                  — County Administrator, Midwest Municipality
                </p>
              </div>
            </Card>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="py-16 px-4 bg-muted/50">
          <div className="container mx-auto max-w-4xl">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-foreground mb-4">Frequently Asked Questions</h2>
            </div>
            <div className="space-y-6">
              {faqs.map((faq, index) => (
                <Card key={index} className="p-6">
                  <h3 className="text-lg font-semibold text-foreground mb-2">{faq.question}</h3>
                  <p className="text-muted-foreground">{faq.answer}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA Section */}
        <section className="py-20 px-4 bg-gradient-to-br from-primary/10 via-background to-background">
          <div className="container mx-auto max-w-4xl text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-6">
              Request a Municipal Recovery Program Review
            </h2>
            <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Partner with us to recover outstanding public debts efficiently and compliantly — no upfront cost, no risk to your agency.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" asChild data-cta-id="cta_footer_government_submit">
                <Link to="/submit-your-case">Submit Your Cases</Link>
              </Button>
              <Button size="lg" variant="outline" asChild data-cta-id="cta_footer_government_calculator">
                <Link to="/calculator">Calculate Potential Recovery</Link>
              </Button>
            </div>
          </div>
        </section>
      </div>

      <Footer />
    </>
  );
}