import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Search, 
  FileText, 
  Gavel, 
  Wallet, 
  Home, 
  Handshake,
  TrendingUp,
  CheckCircle2,
  ArrowRight
} from "lucide-react";
import { Link } from "react-router-dom";
import Footer from "@/components/Footer";
import { useTracking } from "@/hooks/useTracking";
import { Navigation } from "@/components/Navigation";

export default function ServicesOverview() {
  useTracking("services_overview", "general");
  const coreServices = [
    {
      icon: Search,
      title: "Asset Discovery & Skip Tracing",
      description: "Using legal skip-tracing methods and licensed data sources, we locate debtors and uncover hidden assets.",
      includes: [
        "Address, employment, and property tracing",
        "Vehicle and vessel ownership checks (including U.S. Coast Guard records)",
        "Bank account identification (checking, savings, money-market, CDs, safe-deposit boxes)",
        "Real-estate and business ownership verification"
      ]
    },
    {
      icon: FileText,
      title: "Post-Judgment Discovery & Court Orders",
      description: "We lawfully compel financial disclosure to expose assets.",
      includes: [
        "Interrogatories & debtor examinations",
        "Subpoenas and document inspections",
        "Turnover orders requiring debtors to surrender assets",
        "Third-party examinations (employers, banks, contractors)"
      ]
    },
    {
      icon: Gavel,
      title: "Writs & Execution Levies",
      description: "Once assets are located, we file writs of execution through the court and coordinate with sheriffs or constables to seize property or funds.",
      includes: [
        "Real and personal-property levies",
        "Third-party levies (banks, PayPal, brokerage, etc.)",
        "Safe-deposit-box seizures",
        "Bond levies and other special-asset seizures"
      ]
    },
    {
      icon: Wallet,
      title: "Wage Garnishment & Income Interception",
      description: "We obtain court orders directing employers to withhold part of the debtor's paycheck until your judgment is paid.",
      includes: [
        "Standard wage garnishments",
        "Independent-contractor intercepts (non-employee income)",
        "Federal or military employment garnishments where permitted",
        "Compliance monitoring and renewal filings"
      ]
    },
    {
      icon: Home,
      title: "Judgment Liens & UCC Filings",
      description: "We secure your judgment through liens that attach to real or business property, ensuring payment upon sale or refinance.",
      includes: [
        "County-recorded judgment liens",
        "UCC liens on business assets, receivables, and inventory (renewed every five years)",
        "Lien release filings once satisfied"
      ]
    },
    {
      icon: Handshake,
      title: "Negotiation & Settlement Enforcement",
      description: "Where practical, we negotiate payment plans or lump-sum settlements that accelerate recovery while preserving compliance.",
      includes: [
        "Court-approved stipulations",
        "Voluntary installment agreements",
        "Partial satisfaction filings upon completion"
      ]
    },
    {
      icon: TrendingUp,
      title: "Interest & Cost Recovery",
      description: "We calculate and file post-judgment interest and allowable court costs so creditors recover the full legal amount owed, not just the base judgment.",
      includes: []
    }
  ];

  const addOnServices = [
    "Credit-reporting of judgments via lien filings",
    "People-locate or background checks for creditors with multiple cases",
    "Portfolio management for investors or law-firm partners",
    "Asset-research reports via verified data vendors (GLB Act, FCRA, FDCPA compliant)"
  ];

  const processSteps = [
    {
      number: "01",
      title: "Case Assignment & Verification",
      description: "You submit your judgment and debtor details."
    },
    {
      number: "02",
      title: "Asset Discovery",
      description: "We trace assets, income, and property."
    },
    {
      number: "03",
      title: "Enforcement Action",
      description: "We file and execute court writs, garnishments, or levies."
    },
    {
      number: "04",
      title: "Payment & Reporting",
      description: "Funds are collected, interest applied, and net recovery remitted to you."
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
              Complete Enforcement Solutions
            </Badge>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 text-foreground">
              Comprehensive Judgment Enforcement — All in One Place.
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              From locating debtors to executing garnishments and liens, we handle every step of enforcement so you finally get paid.
            </p>
            <Button size="lg" className="text-lg" asChild>
              <Link to="/submit-your-case" data-cta-id="cta_hero_services_submit">Request a Free Case Evaluation</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Core Services Section */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-3xl font-bold mb-12 text-center text-foreground">
              Core Service Categories
            </h2>
            <div className="grid lg:grid-cols-2 gap-8">
              {coreServices.map((service, index) => {
                const Icon = service.icon;
                return (
                  <Card key={index} className="h-full">
                    <CardHeader>
                      <div className="flex items-start gap-4">
                        <div className="p-3 rounded-lg bg-primary/10 text-primary">
                          <Icon className="w-6 h-6" />
                        </div>
                        <div className="flex-1">
                          <CardTitle className="text-xl mb-2">{service.title}</CardTitle>
                          <p className="text-muted-foreground">{service.description}</p>
                        </div>
                      </div>
                    </CardHeader>
                    {service.includes.length > 0 && (
                      <CardContent>
                        <div className="space-y-2">
                          <p className="font-semibold text-sm text-foreground mb-3">Includes:</p>
                          <ul className="space-y-2">
                            {service.includes.map((item, idx) => (
                              <li key={idx} className="flex items-start gap-2 text-sm">
                                <CheckCircle2 className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                                <span className="text-muted-foreground">{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </CardContent>
                    )}
                  </Card>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Add-On Services Section */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold mb-8 text-center text-foreground">
              Optional Add-On Services
            </h2>
            <p className="text-center text-muted-foreground mb-8">
              Available depending on case type and jurisdiction
            </p>
            <div className="grid md:grid-cols-2 gap-4">
              {addOnServices.map((service, index) => (
                <Card key={index}>
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                      <p className="text-foreground">{service}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Process Overview Section */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-3xl font-bold mb-12 text-center text-foreground">
              Service Process Overview
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
              {processSteps.map((step, index) => (
                <div key={index} className="relative">
                  <Card className="h-full">
                    <CardContent className="pt-6">
                      <div className="text-5xl font-bold text-primary/20 mb-4">
                        {step.number}
                      </div>
                      <h3 className="text-lg font-bold text-foreground mb-3">
                        {step.title}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {step.description}
                      </p>
                    </CardContent>
                  </Card>
                  {index < processSteps.length - 1 && (
                    <div className="hidden lg:block absolute top-1/2 -right-4 transform -translate-y-1/2">
                      <ArrowRight className="w-8 h-8 text-primary/30" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section id="contact" className="py-20 bg-primary text-primary-foreground">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">
            Start Your Recovery — No Upfront Fees, No Risk.
          </h2>
          <p className="text-xl mb-8 text-primary-foreground/90 max-w-2xl mx-auto">
            Let us handle the complex enforcement process while you focus on your business. Our contingency-based model means you only pay when we succeed.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" variant="secondary" className="text-lg" asChild>
              <Link to="/submit-your-case" data-cta-id="cta_footer_services_submit">Submit Your Case</Link>
            </Button>
            <Button size="lg" variant="outline" className="text-lg border-primary-foreground text-primary-foreground hover:bg-primary-foreground hover:text-primary" asChild>
              <Link to="/calculator" data-cta-id="cta_footer_services_calculator">Calculate Recovery Value</Link>
            </Button>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}