import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Search, 
  Gavel, 
  Wallet, 
  Handshake,
  Home,
  Briefcase,
  Wrench,
  Heart,
  Scale,
  User,
  TrendingUp,
  Building2,
  Landmark,
  DollarSign,
  CheckCircle2,
  MapPin,
  Star,
  Shield,
  Eye,
  ArrowRight
} from "lucide-react";
import { Link } from "react-router-dom";
import Footer from "@/components/Footer";
import { useTracking } from "@/hooks/useTracking";
import { SEO, organizationSchema, createLegalServiceSchema } from "@/components/SEO";
import { Navigation } from "@/components/Navigation";
import heroImage from "/images/heroes/midwest-cityscape.jpg";
import RecoveryToolsTabs from "@/components/RecoveryToolsTabs";
import LiveStatsTicker from "@/components/LiveStatsTicker";
import TestimonialCarousel from "@/components/TestimonialCarousel";
import ComparisonTable from "@/components/ComparisonTable";
import UrgencyBadge from "@/components/UrgencyBadge";
import ExitIntentPopup from "@/components/ExitIntentPopup";

export default function Index() {
  useTracking("home", "general");
  const trustBadges = [
    { icon: DollarSign, stat: "$2.8M+", label: "Collected for Clients" },
    { icon: Scale, stat: "1,200+", label: "Judgments Processed" },
    { icon: Star, stat: "4.9/5", label: "Client Rating" },
    { icon: MapPin, stat: "5 States", label: "Midwest Coverage" }
  ];

  const problems = [
    "Debtors move, hide, or change jobs.",
    "Enforcement paperwork is complicated.",
    "Attorneys charge more than the judgment is worth.",
    "Traditional collectors give up early."
  ];

  const solutions = [
    "Licensed skip-tracing and asset discovery tools",
    "Expert court filings handled for you",
    "Multi-state enforcement in one place",
    "Transparent, risk-free process"
  ];

  const services = [
    {
      icon: Search,
      title: "Asset Discovery & Skip Tracing",
      description: "Find income and property fast."
    },
    {
      icon: Gavel,
      title: "Post-Judgment Enforcement",
      description: "Wage garnishments, levies, and liens."
    },
    {
      icon: Wallet,
      title: "Portfolio & Multi-State Recovery",
      description: "Handle multiple cases under one contract."
    },
    {
      icon: Handshake,
      title: "Negotiated Settlements",
      description: "Flexible payment plans that increase recovery rates."
    }
  ];

  const industries = [
    { icon: Home, title: "Landlords", link: "/landlord-judgment-recovery" },
    { icon: Briefcase, title: "Small Business", link: "/small-business-judgment-recovery" },
    { icon: Wrench, title: "Contractors", link: "/contractor-judgment-recovery" },
    { icon: Heart, title: "Medical", link: "/medical-judgment-recovery" },
    { icon: Scale, title: "Law Firms", link: "/attorney-judgment-enforcement" },
    { icon: User, title: "Individuals", link: "/individual-judgment-recovery" },
    { icon: TrendingUp, title: "Investors", link: "/judgment-investor-recovery" },
    { icon: Building2, title: "Lenders", link: "/lender-judgment-recovery" },
    { icon: Landmark, title: "Government", link: "/government-judgment-recovery" }
  ];

  const caseResults = [
    { type: "Eviction Judgment", amount: "$3,100", result: "Paid in full within 90 days via wage garnishment" },
    { type: "Contractor Case", amount: "$6,200", result: "Recovered through property lien in six months" },
    { type: "Small Business", amount: "$5,600", result: "Bank levy enforced, funds remitted in 3 months" },
    { type: "Medical Provider", amount: "$2,400", result: "Bank levy collected; funds disbursed within 60 days" }
  ];

  const states = ["Michigan", "Indiana", "Illinois", "Wisconsin", "Minnesota"];

  const whyChooseUs = [
    { icon: DollarSign, feature: "No Upfront Fees", benefit: "You pay only after successful recovery." },
    { icon: Search, feature: "Advanced Asset Discovery", benefit: "We find what others miss." },
    { icon: Eye, feature: "Transparent Reporting", benefit: "Monthly updates via secure portal." },
    { icon: MapPin, feature: "Multi-State Enforcement", benefit: "Consistent results across five states." },
    { icon: Shield, feature: "Legal Compliance", benefit: "100% court-approved processes." }
  ];

  const faqs = [
    { q: "How long does it take to collect?", a: "60–120 days on average." },
    { q: "What if the debtor has no assets?", a: "We keep your case active for future asset discovery." },
    { q: "Do I owe anything upfront?", a: "No — we only get paid if we recover." }
  ];

  return (
    <div className="min-h-screen bg-background">
      <ExitIntentPopup />
      <SEO
        title="Great Lakes Recovery Solutions | Turn Court Victories Into Real Money"
        description="Expert judgment enforcement across MI, IN, IL, WI, and MN. No upfront fees. We locate debtors, enforce judgments, and collect what you're owed. Contingency-based recovery."
        canonical="/"
        schemas={[
          organizationSchema,
          createLegalServiceSchema(
            "/",
            "Post-judgment enforcement and debt collection",
            "Professional recovery services that turn court victories into real money through wage garnishments, bank levies, and asset discovery."
          )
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
          <div className="max-w-5xl mx-auto text-center">
            <h1 className="text-4xl md:text-5xl lg:text-7xl font-bold mb-6 text-foreground">
              Turn Your Court Victory Into Real Money — Fast.
            </h1>
            <p className="text-xl md:text-2xl text-muted-foreground mb-8 max-w-3xl mx-auto">
              You've already won in court. We handle the rest — locating debtors, enforcing judgments, and collecting what you're owed across Michigan, Indiana, Illinois, Wisconsin, and Minnesota.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
              <Button size="lg" asChild>
                <Link to="/auth" data-cta-id="cta_hero_home_signup">Sign Up Now - It's Free</Link>
              </Button>
              <Button size="lg" className="text-lg" asChild>
                <Link to="/contact-us" data-cta-id="cta_hero_home_submit">Get Your Free Case Evaluation</Link>
              </Button>
              <Button size="lg" variant="outline" className="text-lg" asChild>
                <Link to="/how-it-works" data-cta-id="cta_hero_home_learn">See How It Works</Link>
              </Button>
            </div>

            {/* Trust Badges */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mt-16">
              {trustBadges.map((badge, index) => {
                const Icon = badge.icon;
                return (
                  <div key={index} className="text-center">
                    <div className="inline-flex p-3 rounded-lg bg-primary/10 text-primary mb-3">
                      <Icon className="w-6 h-6" />
                    </div>
                    <div className="text-2xl font-bold text-foreground">{badge.stat}</div>
                    <div className="text-sm text-muted-foreground">{badge.label}</div>
                  </div>
                );
              })}
            </div>

            {/* Live Stats Ticker */}
            <div className="mt-12 max-w-3xl mx-auto space-y-4">
              <LiveStatsTicker />
              <div className="flex flex-wrap gap-3 justify-center">
                <UrgencyBadge type="submissions" />
                <UrgencyBadge type="active-cases" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Value Proposition */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-3xl md:text-4xl font-bold mb-6 text-foreground">
              You Won Your Case — Now Let's Get You Paid.
            </h2>
            <p className="text-lg text-muted-foreground mb-6">
              Most creditors never see a dime after winning a court judgment. We bridge that gap — through professional, court-approved enforcement that turns judgments into real recoveries.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-6 mb-8">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-accent" />
                <span className="font-semibold">No Upfront Fees</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-accent" />
                <span className="font-semibold">No Hidden Costs</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-accent" />
                <span className="font-semibold">No Recovery, No Fee</span>
              </div>
            </div>
            <Button size="lg" asChild>
              <Link to="/contact-us" data-cta-id="cta_value_home_submit">Start My Recovery Now</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Problem/Solution Section */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-3xl font-bold mb-12 text-center text-foreground">
              Why So Many Judgments Go Unpaid
            </h2>
            <div className="grid md:grid-cols-2 gap-12">
              {/* Problems */}
              <div>
                <h3 className="text-xl font-bold mb-6 text-foreground">Common Challenges:</h3>
                <div className="space-y-4">
                  {problems.map((problem, index) => (
                    <div key={index} className="flex items-start gap-3">
                      <div className="w-2 h-2 rounded-full bg-destructive mt-2" />
                      <p className="text-muted-foreground">{problem}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Solutions */}
              <div>
                <h3 className="text-xl font-bold mb-6 text-foreground">Our Solution:</h3>
                <div className="space-y-4">
                  {solutions.map((solution, index) => (
                    <div key={index} className="flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      <p className="text-foreground font-medium">{solution}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-5xl mx-auto text-center">
            <h2 className="text-3xl font-bold mb-12 text-foreground">
              How It Works
            </h2>
            <div className="grid md:grid-cols-3 gap-8">
              <Card>
                <CardContent className="pt-8 text-center">
                  <div className="inline-flex p-4 rounded-lg bg-primary/10 text-primary mb-4">
                    <div className="text-2xl font-bold">1</div>
                  </div>
                  <h3 className="text-xl font-bold mb-3 text-foreground">Submit Your Judgment</h3>
                  <p className="text-muted-foreground">Send us your case for a free review.</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-8 text-center">
                  <div className="inline-flex p-4 rounded-lg bg-primary/10 text-primary mb-4">
                    <div className="text-2xl font-bold">2</div>
                  </div>
                  <h3 className="text-xl font-bold mb-3 text-foreground">We Locate & Enforce</h3>
                  <p className="text-muted-foreground">We find assets and file garnishments, levies, or liens.</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-8 text-center">
                  <div className="inline-flex p-4 rounded-lg bg-primary/10 text-primary mb-4">
                    <div className="text-2xl font-bold">3</div>
                  </div>
                  <h3 className="text-xl font-bold mb-3 text-foreground">You Get Paid</h3>
                  <p className="text-muted-foreground">You receive your share directly once funds are collected.</p>
                </CardContent>
              </Card>
            </div>
            <div className="mt-8">
              <Button size="lg" variant="outline" asChild>
                <Link to="/how-it-works" data-cta-id="cta_process_home_learn">
                  See Full Process
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Recovery Tools */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold mb-4 text-foreground">
                Evaluate Your Recovery Potential
              </h2>
              <p className="text-lg text-muted-foreground">
                Calculate your judgment interest or assess your case — free, no obligations.
              </p>
            </div>
            <RecoveryToolsTabs defaultTab="calculator" />
          </div>
        </div>
      </section>

      {/* Services Snapshot */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-3xl font-bold mb-6 text-center text-foreground">
              Enforcement Tools That Get Results
            </h2>
            <p className="text-lg text-muted-foreground text-center mb-12 max-w-3xl mx-auto">
              Our services combine investigative skill, legal process, and technology to make judgment recovery possible.
            </p>
            <div className="grid md:grid-cols-2 gap-6">
              {services.map((service, index) => {
                const Icon = service.icon;
                return (
                  <Card key={index}>
                    <CardContent className="pt-6">
                      <div className="flex items-start gap-4">
                        <div className="p-3 rounded-lg bg-primary/10 text-primary">
                          <Icon className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-lg font-bold text-foreground mb-2">{service.title}</h3>
                          <p className="text-muted-foreground">{service.description}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
            <div className="text-center mt-8">
              <Button size="lg" variant="outline" asChild>
                <Link to="/services-overview" data-cta-id="cta_services_home_learn">
                  View All Services
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Industries We Serve */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-3xl font-bold mb-6 text-center text-foreground">
              Trusted by Creditors Across Every Industry
            </h2>
            <p className="text-lg text-muted-foreground text-center mb-12">
              We help individuals, professionals, and businesses enforce court judgments of all sizes.
            </p>
            <div className="grid grid-cols-3 md:grid-cols-5 lg:grid-cols-9 gap-4">
              {industries.map((industry, index) => {
                const Icon = industry.icon;
                return (
                  <Link key={index} to={industry.link} className="group">
                    <Card className="h-full transition-all hover:shadow-lg hover:scale-105 hover:border-primary/50">
                      <CardContent className="pt-6 text-center">
                        <div className="inline-flex p-3 rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-all mb-2">
                          <Icon className="w-6 h-6" />
                        </div>
                        <p className="text-xs font-semibold">{industry.title}</p>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
            <div className="text-center mt-8">
              <Button size="lg" variant="outline" asChild>
                <Link to="/industries-we-serve" data-cta-id="cta_industries_home_learn">
                  See All Industries
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Case Results */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-3xl font-bold mb-12 text-center text-foreground">
              Real Clients. Real Recoveries.
            </h2>
            <div className="grid md:grid-cols-2 gap-6 mb-12">
              {caseResults.map((result, index) => (
                <Card key={index}>
                  <CardContent className="pt-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <Badge variant="secondary" className="mb-2">{result.type}</Badge>
                        <div className="text-2xl font-bold text-primary">{result.amount}</div>
                      </div>
                      <CheckCircle2 className="w-6 h-6 text-accent" />
                    </div>
                    <p className="text-muted-foreground">{result.result}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Testimonials */}
            <div className="mt-12">
              <h3 className="text-2xl font-bold mb-8 text-center text-foreground">What Our Clients Say</h3>
              <TestimonialCarousel />
              <div className="text-center mt-8">
                <Button variant="outline" asChild>
                  <Link to="/success-stories">
                    Read More Success Stories
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Multi-State Coverage */}
      <section className="py-16 bg-primary text-primary-foreground">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold mb-6">
            Serving the Entire Midwest — One Contract, Five States
          </h2>
          <p className="text-xl mb-8 text-primary-foreground/90 max-w-3xl mx-auto">
            We manage enforcement across Michigan, Indiana, Illinois, Wisconsin, and Minnesota. Each case is filed, tracked, and executed according to state law — all under one unified system.
          </p>
          <div className="flex flex-wrap justify-center gap-4 mb-8">
            {states.map((state, index) => (
              <Badge key={index} variant="secondary" className="text-lg py-2 px-6">
                {state}
              </Badge>
            ))}
          </div>
          <Button size="lg" variant="secondary" asChild>
            <Link to="/industries-we-serve">View State Coverage</Link>
          </Button>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-3xl font-bold mb-12 text-center text-foreground">
              The Judgment Recovery Difference
            </h2>
            <div className="space-y-6">
              {whyChooseUs.map((item, index) => {
                const Icon = item.icon;
                return (
                  <Card key={index}>
                    <CardContent className="pt-6">
                      <div className="flex items-start gap-4">
                        <div className="p-3 rounded-lg bg-primary/10 text-primary">
                          <Icon className="w-6 h-6" />
                        </div>
                        <div className="flex-1">
                          <h3 className="text-lg font-bold text-foreground mb-2">{item.feature}</h3>
                          <p className="text-muted-foreground">{item.benefit}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Preview */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold mb-12 text-center text-foreground">
              Common Questions
            </h2>
            <div className="space-y-4 mb-8">
              {faqs.map((faq, index) => (
                <Card key={index}>
                  <CardContent className="pt-6">
                    <h3 className="font-bold text-foreground mb-2">{faq.q}</h3>
                    <p className="text-muted-foreground">{faq.a}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="text-center">
              <Button size="lg" variant="outline" asChild>
                <Link to="/contact-us">
                  See Full FAQ
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-3xl font-bold mb-4 text-center text-foreground">
              Why Choose Great Lakes Recovery?
            </h2>
            <p className="text-lg text-muted-foreground text-center mb-12 max-w-3xl mx-auto">
              Compare your options and see why specialized judgment enforcement gets better results.
            </p>
            <ComparisonTable />
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 bg-gradient-to-br from-primary/10 via-background to-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6 text-foreground">
            Ready to Recover What You're Owed?
          </h2>
          <p className="text-xl text-muted-foreground mb-8 max-w-3xl mx-auto">
            Submit your judgment today for a free, confidential review — and let our experts handle the rest.
          </p>
          <Button size="lg" className="text-lg mb-6" asChild>
            <Link to="/contact-us" data-cta-id="cta_final_home_submit">Get Free Case Evaluation</Link>
          </Button>
          <p className="text-sm text-muted-foreground">
            No hidden fees. No contracts required. We only succeed when you do.
          </p>
        </div>
      </section>

      <Footer />
    </div>
  );
}