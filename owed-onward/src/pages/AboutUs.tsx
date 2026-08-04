import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Shield, 
  Eye, 
  TrendingUp, 
  Award, 
  Users,
  CheckCircle2,
  MapPin,
  Briefcase,
  DollarSign,
  Star
} from "lucide-react";
import { Link } from "react-router-dom";
import Footer from "@/components/Footer";
import { Navigation } from "@/components/Navigation";

export default function AboutUs() {
  const values = [
    {
      icon: Shield,
      title: "Integrity",
      description: "We follow the law to the letter and always put the client's trust first."
    },
    {
      icon: Eye,
      title: "Transparency",
      description: "Clients receive full updates, real-time progress, and clear reporting."
    },
    {
      icon: TrendingUp,
      title: "Performance-Based",
      description: "We only earn when we succeed — no recovery, no fee."
    },
    {
      icon: Award,
      title: "Expertise",
      description: "Our team is trained in legal recovery procedures across five states."
    },
    {
      icon: Users,
      title: "Respect",
      description: "We treat both creditors and debtors professionally — every case, every time."
    }
  ];

  const states = [
    {
      name: "Michigan",
      description: "Primary operations and court filings"
    },
    {
      name: "Indiana",
      description: "Wage garnishments and levies"
    },
    {
      name: "Illinois",
      description: "Advanced asset discovery and enforcement filing"
    },
    {
      name: "Wisconsin",
      description: "State-compliant post-judgment enforcement"
    },
    {
      name: "Minnesota",
      description: "Cross-state debtor tracing and wage orders"
    }
  ];

  const achievements = [
    {
      icon: Briefcase,
      stat: "1,200+",
      label: "Judgments Processed"
    },
    {
      icon: DollarSign,
      stat: "$2.8M+",
      label: "Collected for Clients"
    },
    {
      icon: MapPin,
      stat: "5 States",
      label: "Active Coverage"
    },
    {
      icon: Star,
      stat: "4.9/5",
      label: "Client Satisfaction"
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
              Trusted Midwest Experts
            </Badge>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 text-foreground">
              Turning Court Victories Into Real Recoveries Since 2025.
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              Great Lakes Recovery Solutions helps creditors, businesses, and individuals across the Midwest collect what they've already won — ethically, legally, and efficiently.
            </p>
            <Button size="lg" className="text-lg" asChild>
              <Link to="/submit-your-case">Get a Free Case Evaluation</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Our Story Section */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold mb-8 text-center text-foreground">
              Our Story
            </h2>
            <div className="prose prose-lg max-w-none text-muted-foreground space-y-4">
              <p>
                Great Lakes Recovery Solutions was founded in 2025 with one simple goal — to help people actually collect the money they've already been awarded in court.
              </p>
              <p>
                After seeing thousands of creditors win lawsuits but never see a dime, our team built a transparent, tech-enabled system that handles every stage of post-judgment enforcement, from locating debtors to filing garnishments.
              </p>
              <p>
                We started in Michigan and now serve five states — Michigan, Indiana, Illinois, Wisconsin, and Minnesota — providing creditors a professional, risk-free alternative to traditional collection agencies.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Our Mission Section */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold mb-8 text-center text-foreground">
              Our Mission
            </h2>
            <Card className="bg-primary/5 border-primary/20">
              <CardContent className="pt-8 text-center">
                <p className="text-2xl font-bold text-foreground mb-6">
                  To turn court judgments into real recoveries — quickly, lawfully, and without financial risk to the creditor.
                </p>
                <div className="space-y-4 text-lg text-muted-foreground">
                  <p>
                    We believe in fairness, accountability, and simplicity.
                  </p>
                  <p>
                    When a judge says you're owed money, you shouldn't have to fight again to get it.
                  </p>
                  <p className="font-semibold text-foreground">
                    We handle the fight — you keep your peace of mind.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Our Values Section */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-3xl font-bold mb-12 text-center text-foreground">
              Our Values
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {values.map((value, index) => {
                const Icon = value.icon;
                return (
                  <Card key={index}>
                    <CardContent className="pt-6">
                      <div className="flex flex-col items-center text-center gap-4">
                        <div className="p-4 rounded-lg bg-primary/10 text-primary">
                          <Icon className="w-8 h-8" />
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-foreground mb-2">
                            {value.title}
                          </h3>
                          <p className="text-muted-foreground">
                            {value.description}
                          </p>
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

      {/* Our Team Approach Section */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold mb-8 text-center text-foreground">
              Our Team Approach
            </h2>
            <div className="space-y-6 text-lg text-muted-foreground">
              <p className="text-center text-xl font-semibold text-foreground">
                We're not a collection agency.
              </p>
              <p>
                We're a specialized judgment enforcement service — a blend of legal knowledge, technology, and investigative skill.
              </p>
              <p>
                Each case is handled by a dedicated recovery specialist who coordinates with licensed professionals, court systems, and databases to identify and seize assets within the law.
              </p>
              <p>
                Every client has secure access to their case updates, recovery progress, and payment tracking through our online portal.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Our Coverage Section */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-3xl font-bold mb-8 text-center text-foreground">
              Our Coverage
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {states.map((state, index) => (
                <Card key={index}>
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-3">
                      <MapPin className="w-5 h-5 text-primary shrink-0 mt-1" />
                      <div>
                        <h3 className="font-bold text-foreground mb-2">{state.name}</h3>
                        <p className="text-sm text-muted-foreground">{state.description}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="text-center">
              <p className="text-muted-foreground">
                We operate entirely remotely and securely, allowing fast case intake and multi-state action without physical office limitations.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Achievements Section */}
      <section className="py-16 bg-primary text-primary-foreground">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
              {achievements.map((achievement, index) => {
                const Icon = achievement.icon;
                return (
                  <div key={index} className="text-center">
                    <div className="inline-flex p-4 rounded-lg bg-primary-foreground/10 mb-4">
                      <Icon className="w-8 h-8" />
                    </div>
                    <div className="text-4xl font-bold mb-2">{achievement.stat}</div>
                    <div className="text-sm text-primary-foreground/80">{achievement.label}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Client Promise Section */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold mb-8 text-center text-foreground">
              Client Promise
            </h2>
            <Card className="bg-accent/10 border-accent/20">
              <CardContent className="pt-8">
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-6 h-6 text-accent shrink-0 mt-1" />
                    <p className="text-lg text-foreground">
                      We'll never ask for payment upfront.
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-6 h-6 text-accent shrink-0 mt-1" />
                    <p className="text-lg text-foreground">
                      We'll never hide costs or conditions.
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-6 h-6 text-accent shrink-0 mt-1" />
                    <p className="text-lg text-foreground">
                      And we'll never stop until every enforceable option is exhausted.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <section id="contact" className="py-20 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6 text-foreground">
            Ready to See What's Possible?
          </h2>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Let's turn your judgment into money in your pocket.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" className="text-lg" asChild>
              <Link to="/submit-your-case">Start Your Free Case Evaluation</Link>
            </Button>
            <Button size="lg" variant="outline" className="text-lg" asChild>
              <Link to="/how-it-works">Learn How It Works</Link>
            </Button>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}