import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, TrendingUp, Clock, DollarSign } from "lucide-react";
import { Link } from "react-router-dom";
import Footer from "@/components/Footer";
import { Navigation } from "@/components/Navigation";
import { SEO } from "@/components/SEO";

interface CaseStudy {
  id: string;
  title: string;
  industry: string;
  state: string;
  amount: string;
  recovered: string;
  recoveryRate: number;
  timeline: string;
  challenge: string;
  strategy: string[];
  result: string;
  quote: string;
}

export default function SuccessStories() {
  const [filter, setFilter] = useState<string>("all");

  const caseStudies: CaseStudy[] = [
    {
      id: "wayne-county-eviction",
      title: "$3,100 Eviction Judgment - Wayne County, MI",
      industry: "Landlord",
      state: "MI",
      amount: "$3,100",
      recovered: "$3,100",
      recoveryRate: 100,
      timeline: "87 days",
      challenge: "Tenant disappeared after eviction, no forwarding address, claimed to be unemployed during court proceedings.",
      strategy: [
        "Conducted comprehensive skip trace revealing new out-of-state employment",
        "Domesticated judgment to debtor's new state",
        "Filed wage garnishment with new employer",
        "Negotiated direct payment plan to avoid garnishment fees"
      ],
      result: "Full recovery achieved in 87 days through wage garnishment. Client received 100% of judgment plus statutory interest.",
      quote: "I thought this money was gone forever. They found my former tenant in another state and got me paid in full."
    },
    {
      id: "lake-county-contractor",
      title: "$6,200 Contractor Case - Lake County, IN",
      industry: "Contractor",
      state: "IN",
      amount: "$6,200",
      recovered: "$6,200",
      recoveryRate: 100,
      timeline: "6 months",
      challenge: "Homeowner claimed bankruptcy shortly after judgment. Property appeared to have significant equity but was underwater according to debtor.",
      strategy: [
        "Verified bankruptcy filing and exemption claims",
        "Obtained property appraisal showing actual equity",
        "Filed property lien during bankruptcy proceedings",
        "Waited for bankruptcy discharge",
        "Homeowner refinanced to access equity"
      ],
      result: "Paid in full when homeowner refinanced property 6 months later. Lien position protected our client's interest throughout bankruptcy.",
      quote: "When they filed bankruptcy, I assumed I'd never see a dime. The lien strategy worked perfectly."
    },
    {
      id: "cook-county-business",
      title: "$5,600 Small Business - Cook County, IL",
      industry: "Small Business",
      state: "IL",
      amount: "$5,600",
      recovered: "$5,200",
      recoveryRate: 93,
      timeline: "4 months",
      challenge: "Customer moved from Illinois to Wisconsin, changed banks, and stopped responding to all contact attempts.",
      strategy: [
        "Domesticated IL judgment to Wisconsin",
        "Located new bank through employment income deposits",
        "Filed bank levy in Wisconsin",
        "Negotiated settlement to avoid levy execution"
      ],
      result: "$5,200 recovered (93%) through settlement. Debtor paid lump sum to avoid levy and additional collection costs.",
      quote: "Cross-state collection seemed impossible. They handled everything and got me most of what I was owed."
    },
    {
      id: "milwaukee-medical",
      title: "$2,400 Medical Provider - Milwaukee, WI",
      industry: "Medical",
      state: "WI",
      amount: "$2,400",
      recovered: "$2,400",
      recoveryRate: 100,
      timeline: "4 months",
      challenge: "Patient changed jobs multiple times, making wage garnishment difficult to maintain. Previous collection agency gave up after first attempt.",
      strategy: [
        "Set up employment verification monitoring",
        "Filed wage garnishment with first verified employer",
        "When debtor changed jobs, immediately updated garnishment",
        "Maintained communication with debtor about payment options"
      ],
      result: "Full recovery through payroll deduction over 4 months. Garnishment transferred seamlessly between employers.",
      quote: "Other collectors said it was impossible with someone who keeps changing jobs. They made it work."
    },
    {
      id: "multi-state-portfolio",
      title: "$8,900 Portfolio Case - 3 States",
      industry: "Multiple",
      state: "Multi-State",
      amount: "$8,900",
      recovered: "$7,800",
      recoveryRate: 88,
      timeline: "8 months",
      challenge: "Single debtor with multiple small judgments across Michigan, Indiana, and Illinois. Each judgment under $3,000 making individual enforcement uneconomical.",
      strategy: [
        "Consolidated enforcement strategy across all three states",
        "Domesticated all judgments to debtor's current residence state",
        "Located primary employer and significant bank accounts",
        "Executed coordinated garnishment and levy",
        "Negotiated global settlement for all judgments"
      ],
      result: "$7,800 recovered (88% across all judgments). Settlement covered most of principal and avoided extensive enforcement costs.",
      quote: "Dealing with multiple small judgments was a nightmare. They bundled everything and got me nearly 90% back."
    },
    {
      id: "hennepin-property-damage",
      title: "$4,300 Landlord Case - Hennepin County, MN",
      industry: "Landlord",
      state: "MN",
      amount: "$4,300",
      recovered: "$4,300",
      recoveryRate: 100,
      timeline: "4 months",
      challenge: "Tenant was active-duty military, requiring SCRA compliance. Property damage judgment obtained but enforcement delayed by deployment.",
      strategy: [
        "Verified military status and deployment dates",
        "Maintained SCRA compliance throughout process",
        "Monitored for end of deployment",
        "Filed bank levy immediately post-deployment",
        "Recovered funds from bank account within 30 days"
      ],
      result: "Full recovery including statutory interest. Completely SCRA compliant process protected client from legal challenges.",
      quote: "I didn't even know SCRA was a thing. They navigated all the military protections and still got me paid."
    }
  ];

  const filteredStudies = filter === "all" 
    ? caseStudies 
    : filter === "state"
    ? caseStudies.filter(cs => ["MI", "IN", "IL", "WI", "MN"].includes(cs.state))
    : caseStudies.filter(cs => cs.industry.toLowerCase().includes(filter.toLowerCase()));

  const industries = ["all", "Landlord", "Contractor", "Small Business", "Medical"];

  return (
    <div className="min-h-screen bg-background">
      <SEO 
        title="Success Stories | Real Judgment Recovery Cases"
        description="Read real case studies of successful judgment recoveries. See how we've helped creditors, landlords, and businesses collect on judgments across 5 Midwest states."
        canonical="/success-stories"
      />
      <Navigation />

      {/* Hero Section */}
      <section className="py-20 bg-gradient-to-b from-primary/5 to-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto text-center">
            <Badge className="mb-4" variant="secondary">
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Proven Results
            </Badge>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 text-foreground">
              Real Cases, Real Recoveries
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              See exactly how we've helped creditors like you turn judgments into cash. Every case is real, every result is documented.
            </p>
          </div>
        </div>
      </section>

      {/* Filter Section */}
      <section className="py-8 bg-background border-b">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap gap-3 justify-center">
            {industries.map((industry) => (
              <Button
                key={industry}
                variant={filter === industry ? "default" : "outline"}
                onClick={() => setFilter(industry)}
                size="sm"
              >
                {industry === "all" ? "All Cases" : industry}
              </Button>
            ))}
          </div>
        </div>
      </section>

      {/* Case Studies Grid */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto space-y-8">
            {filteredStudies.map((study) => (
              <Card key={study.id} className="overflow-hidden">
                <CardContent className="p-0">
                  <div className="grid md:grid-cols-3">
                    {/* Left: Stats */}
                    <div className="bg-primary/5 p-8 space-y-6">
                      <div>
                        <Badge variant="secondary" className="mb-3">{study.industry} • {study.state}</Badge>
                        <h3 className="text-xl font-bold text-foreground mb-2">{study.title}</h3>
                      </div>

                      <div className="space-y-4">
                        <div className="flex items-center gap-3">
                          <DollarSign className="w-5 h-5 text-primary" />
                          <div>
                            <div className="text-sm text-muted-foreground">Amount</div>
                            <div className="font-bold text-lg">{study.amount}</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <TrendingUp className="w-5 h-5 text-accent" />
                          <div>
                            <div className="text-sm text-muted-foreground">Recovered</div>
                            <div className="font-bold text-lg text-accent">{study.recovered}</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <Clock className="w-5 h-5 text-primary" />
                          <div>
                            <div className="text-sm text-muted-foreground">Timeline</div>
                            <div className="font-bold">{study.timeline}</div>
                          </div>
                        </div>

                        <div className="pt-4 border-t">
                          <div className="text-3xl font-bold text-primary">{study.recoveryRate}%</div>
                          <div className="text-sm text-muted-foreground">Recovery Rate</div>
                        </div>
                      </div>
                    </div>

                    {/* Right: Details */}
                    <div className="md:col-span-2 p-8 space-y-6">
                      <div>
                        <h4 className="font-bold text-lg mb-3 text-foreground">The Challenge</h4>
                        <p className="text-muted-foreground">{study.challenge}</p>
                      </div>

                      <div>
                        <h4 className="font-bold text-lg mb-3 text-foreground">Our Strategy</h4>
                        <ul className="space-y-2">
                          {study.strategy.map((step, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                              <span className="text-muted-foreground">{step}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <h4 className="font-bold text-lg mb-3 text-foreground">The Result</h4>
                        <p className="text-foreground font-medium mb-4">{study.result}</p>
                        <div className="bg-accent/10 border-l-4 border-accent p-4 rounded">
                          <p className="text-foreground italic">"{study.quote}"</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-primary text-primary-foreground">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-3xl font-bold mb-4">Ready to Write Your Success Story?</h2>
            <p className="text-lg mb-8 opacity-90">
              Join hundreds of creditors who've recovered their money with our proven enforcement strategies.
            </p>
            <Button size="lg" variant="secondary" asChild>
              <Link to="/submit-your-case">Get Your Free Case Evaluation</Link>
            </Button>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
