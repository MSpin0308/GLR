import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  FileText, 
  Search, 
  Gavel, 
  DollarSign,
  CheckCircle2,
  ArrowDown,
  Shield,
  BarChart3,
  MessageSquare
} from "lucide-react";
import { Link } from "react-router-dom";
import Footer from "@/components/Footer";
import { useTracking } from "@/hooks/useTracking";
import { Navigation } from "@/components/Navigation";

export default function HowItWorks() {
  useTracking("how_it_works", "general");
  const steps = [
    {
      number: "01",
      icon: FileText,
      title: "Submit Your Judgment",
      description: "Provide a copy of your court judgment and any debtor details you have — such as their name, last known address, or employer. You can upload these securely through our online portal or email them directly. Once received, we verify your judgment and confirm eligibility for enforcement in your state.",
      youReceive: [
        "Confirmation of case acceptance",
        "Estimated recovery options",
        "Simple e-sign assignment form"
      ],
      cta: "Start by Submitting Your Case"
    },
    {
      number: "02",
      icon: Search,
      title: "Locate Assets & Income",
      description: "Our team uses licensed databases and investigative tools to legally identify the debtor's assets, property, and income sources. This step determines the most effective recovery method — garnishment, levy, or lien.",
      weHandle: [
        "Employment verification",
        "Bank and property record searches",
        "Vehicle, business, and real-estate ownership checks",
        "Address and contact verification"
      ]
    },
    {
      number: "03",
      icon: Gavel,
      title: "Enforce the Judgment",
      description: "Once assets are located, we take enforcement action through the courts. This includes filing and managing all necessary paperwork — at our expense — to legally seize or intercept payment sources.",
      weHandle: [
        "Wage Garnishments – Collect directly from employer",
        "Bank Levies – Seize funds from active accounts",
        "Property Liens – Secure your judgment against real estate or business assets",
        "Turnover Orders – Compel debtors to surrender assets directly"
      ],
      note: "You'll receive progress updates every 30 days through your secure dashboard."
    },
    {
      number: "04",
      icon: DollarSign,
      title: "You Get Paid",
      description: "Once funds are recovered, we send your portion directly to you. We deduct our agreed contingency percentage and remit the rest — along with an accounting statement.",
      includes: [
        "Total amount collected",
        "Interest earned",
        "Court costs recovered"
      ],
      timeline: "Most clients see initial payments within 60–120 days after enforcement begins."
    }
  ];

  const benefits = [
    {
      icon: Search,
      title: "Thorough Asset Discovery",
      description: "We find income and property others miss."
    },
    {
      icon: Shield,
      title: "Court-Approved Enforcement",
      description: "Every action follows state and federal law."
    },
    {
      icon: MessageSquare,
      title: "Transparent Communication",
      description: "Status updates every 30 days."
    },
    {
      icon: BarChart3,
      title: "Risk-Free Structure",
      description: "No upfront cost. No hourly fees."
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
              Simple, Legal, Risk-Free
            </Badge>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 text-foreground">
              We Make Judgment Enforcement Simple.
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              You've already won in court. Now we'll turn that judgment into real money — quickly, legally, and risk-free.
            </p>
            <Button size="lg" className="text-lg" asChild>
              <Link to="/submit-your-case" data-cta-id="cta_hero_howitworks_submit">Submit Your Judgment for Free Evaluation</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Intro Section */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <p className="text-lg text-muted-foreground leading-relaxed mb-6">
              Recovering money after you've won in court can feel impossible. That's where we come in. Great Lakes Recovery Solutions handles the entire enforcement process — locating the debtor, uncovering assets, and collecting funds — while you stay informed every step of the way.
            </p>
            <p className="text-xl font-semibold text-foreground">
              You pay nothing upfront, and we only get paid when you do.
            </p>
          </div>
        </div>
      </section>

      {/* Process Steps Section */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold mb-12 text-center text-foreground">
              Our 4-Step Process
            </h2>
            <div className="space-y-8">
              {steps.map((step, index) => {
                const Icon = step.icon;
                return (
                  <div key={index} className="relative">
                    <Card className="overflow-hidden">
                      <CardContent className="pt-6">
                        <div className="flex flex-col md:flex-row gap-6">
                          {/* Step Number and Icon */}
                          <div className="flex flex-col items-center md:items-start gap-4">
                            <div className="text-5xl font-bold text-primary/20">
                              {step.number}
                            </div>
                            <div className="p-4 rounded-lg bg-primary/10 text-primary">
                              <Icon className="w-8 h-8" />
                            </div>
                          </div>

                          {/* Content */}
                          <div className="flex-1">
                            <h3 className="text-2xl font-bold text-foreground mb-4">
                              {step.title}
                            </h3>
                            <p className="text-muted-foreground mb-6">
                              {step.description}
                            </p>

                            {/* You'll Receive / We Handle / Includes sections */}
                            {step.youReceive && (
                              <div className="mb-4">
                                <p className="font-semibold text-foreground mb-3">You'll receive:</p>
                                <ul className="space-y-2">
                                  {step.youReceive.map((item, idx) => (
                                    <li key={idx} className="flex items-start gap-2">
                                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                                      <span className="text-muted-foreground">{item}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {step.weHandle && (
                              <div className="mb-4">
                                <p className="font-semibold text-foreground mb-3">We handle:</p>
                                <ul className="space-y-2">
                                  {step.weHandle.map((item, idx) => (
                                    <li key={idx} className="flex items-start gap-2">
                                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                                      <span className="text-muted-foreground">{item}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {step.includes && (
                              <div className="mb-4">
                                <p className="font-semibold text-foreground mb-3">Includes:</p>
                                <ul className="space-y-2">
                                  {step.includes.map((item, idx) => (
                                    <li key={idx} className="flex items-start gap-2">
                                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                                      <span className="text-muted-foreground">{item}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {step.note && (
                              <div className="bg-primary/5 p-4 rounded-lg">
                                <p className="text-sm text-foreground italic">{step.note}</p>
                              </div>
                            )}

                            {step.timeline && (
                              <div className="bg-accent/10 p-4 rounded-lg mt-4">
                                <p className="text-sm text-foreground font-semibold">{step.timeline}</p>
                              </div>
                            )}

                            {step.cta && (
                              <div className="mt-6">
                                <Button variant="outline" asChild>
                                  <Link to="/submit-your-case">{step.cta}</Link>
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Arrow connector */}
                    {index < steps.length - 1 && (
                      <div className="flex justify-center my-6">
                        <ArrowDown className="w-8 h-8 text-primary/40" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* CTA after steps */}
            <div className="text-center mt-12">
              <Button size="lg" asChild>
                <Link to="/submit-your-case" data-cta-id="cta_process_howitworks_submit">Get Started — No Recovery, No Fee</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Why Our Process Works Section */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-3xl font-bold mb-12 text-center text-foreground">
              Why Our Process Works
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {benefits.map((benefit, index) => {
                const Icon = benefit.icon;
                return (
                  <Card key={index}>
                    <CardContent className="pt-6 text-center">
                      <div className="inline-flex p-3 rounded-lg bg-primary/10 text-primary mb-4">
                        <Icon className="w-6 h-6" />
                      </div>
                      <h3 className="font-bold text-foreground mb-2">
                        {benefit.title}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {benefit.description}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <section id="contact" className="py-20 bg-primary text-primary-foreground">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">
            Ready to Finally Collect What You're Owed?
          </h2>
          <p className="text-xl mb-8 text-primary-foreground/90 max-w-2xl mx-auto">
            Submit your judgment now — and let our enforcement team handle the rest.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" variant="secondary" className="text-lg" asChild>
              <Link to="/submit-your-case" data-cta-id="cta_footer_howitworks_submit">Submit My Judgment for Free Evaluation</Link>
            </Button>
            <Button size="lg" variant="outline" className="text-lg border-primary-foreground text-primary-foreground hover:bg-primary-foreground hover:text-primary" asChild>
              <Link to="/services-overview" data-cta-id="cta_footer_howitworks_services">Learn About Our Services</Link>
            </Button>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}