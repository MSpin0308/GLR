import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ArrowRight, Mail } from "lucide-react";
import Footer from "@/components/Footer";
import { SEO, organizationSchema, createFAQSchema, createBreadcrumbSchema } from "@/components/SEO";

const FAQ = () => {
  const generalQuestions = [
    {
      q: "What exactly does Great Lakes Recovery Solutions do?",
      a: "We specialize in post-judgment enforcement — meaning we collect money that's already been awarded to you by a court. We locate debtors, uncover assets, and enforce payment through legal remedies such as wage garnishments, bank levies, and liens."
    },
    {
      q: "Is this the same as a collection agency?",
      a: "No. Collection agencies pursue unpaid bills before a judgment exists. We work after you've won in court — legally enforcing the judgment itself."
    },
    {
      q: "Do I need an attorney to use your services?",
      a: "No. Once your judgment is final, you can assign it to us directly. We handle all filings, enforcement, and court paperwork under your authorization."
    },
    {
      q: "Are you licensed or bonded?",
      a: "Great Lakes Recovery Solutions is not required to hold collection agency licensing in the states we operate (MI, IN, IL, WI, MN). All actions are conducted under the authority of the assigned creditor, fully compliant with each state's post-judgment enforcement laws."
    }
  ];

  const processTimeline = [
    {
      q: "How does your process work?",
      a: "1️⃣ You submit your judgment for free review.\n2️⃣ We locate the debtor's assets and employment.\n3️⃣ We file the necessary enforcement actions.\n4️⃣ Once funds are recovered, we send you your share."
    },
    {
      q: "How long does it take to collect?",
      a: "Most recoveries begin within 60–120 days, depending on debtor cooperation, court timelines, and payment arrangements."
    },
    {
      q: "What happens if the debtor has no assets right now?",
      a: "We keep your case active for periodic re-investigation. Assets can appear later — new jobs, property purchases, or bank activity can trigger renewed enforcement."
    },
    {
      q: "Do I have to appear in court again?",
      a: "Usually not. We handle most filings and appearances. You'll only be involved if the court specifically requires creditor confirmation."
    }
  ];

  const costsFees = [
    {
      q: "Do you charge any upfront fees?",
      a: "No. Our service is 100% contingency-based. You pay nothing unless we recover funds."
    },
    {
      q: "What percentage do you take?",
      a: "We retain a portion of what's recovered, based on the number of cases you assign:\n• 50% for 1–4 judgments\n• 45% for 5–9 judgments\n• 40% for 10+ judgments"
    },
    {
      q: "Are there any hidden costs?",
      a: "No hidden fees. We advance all court costs and only reimburse them from recovered funds."
    },
    {
      q: "Can you recover post-judgment interest and court costs?",
      a: "Yes — we include all statutory interest and approved filing costs in every enforcement action."
    }
  ];

  const enforcement = [
    {
      q: "How do you find where someone works or banks?",
      a: "We use licensed skip-tracing databases, court records, and public filings to legally identify a debtor's employment and banking information."
    },
    {
      q: "Can you enforce judgments in another state?",
      a: "Yes. We operate in Michigan, Indiana, Illinois, Wisconsin, and Minnesota, and can domesticate judgments from other states into these jurisdictions."
    },
    {
      q: "What enforcement tools do you use?",
      a: "• Wage Garnishments\n• Bank Levies\n• Property Liens\n• Asset Turnover Orders\n• Debtor Examinations\n• Post-Judgment Subpoenas"
    },
    {
      q: "Can you enforce against self-employed or business owners?",
      a: "Yes. We identify business income, client payments, and receivables, then file appropriate liens or garnishments."
    }
  ];

  const clientExperience = [
    {
      q: "How will I know what's happening with my case?",
      a: "You'll receive status updates every 30 days via email and can log in to your secure client dashboard for real-time updates."
    },
    {
      q: "How do I get paid when recovery happens?",
      a: "Funds are received into our client trust account, verified, and then your share is disbursed by direct deposit or mailed check."
    },
    {
      q: "Can I assign multiple judgments at once?",
      a: "Yes — we encourage bulk assignment for efficiency and offer discounted contingency rates for volume cases."
    },
    {
      q: "Can I cancel if I change my mind?",
      a: "Yes. If no recovery activity has begun, you can withdraw your assignment at any time."
    }
  ];

  const legalCompliance = [
    {
      q: "Is your process legal in all states you operate?",
      a: "Yes — every action follows that state's judgment enforcement laws and court approval processes."
    },
    {
      q: "Are debtor communications handled professionally?",
      a: "Always. We follow all FDCPA, FCRA, and state compliance standards for ethical and respectful communication."
    },
    {
      q: "Do you report to credit bureaus?",
      a: "Not directly. However, liens and court filings automatically appear in public records, which may affect debtor credit reports."
    },
    {
      q: "Are you a law firm?",
      a: "No — we are a judgment enforcement service, not a law firm. We do not provide legal advice, only enforcement and recovery assistance."
    }
  ];

  const miscellaneous = [
    {
      q: "What types of judgments do you accept?",
      a: "Most civil and small-claims judgments, including:\n• Unpaid rent or property damage\n• Business debts and invoices\n• Personal loans or sales\n• Contractor and service disputes\n• Medical and professional services"
    },
    {
      q: "What's the minimum judgment amount you'll accept?",
      a: "Typically $1,000, but smaller judgments may be accepted depending on enforceability."
    },
    {
      q: "Can you enforce multiple-state portfolios for businesses or law firms?",
      a: "Yes — we consolidate multi-state enforcement under one contract for efficiency."
    },
    {
      q: "What if the debtor files bankruptcy?",
      a: "We stop all enforcement immediately, verify the bankruptcy status, and notify you with next steps."
    }
  ];

  const allFAQs = [
    ...generalQuestions,
    ...processTimeline,
    ...costsFees,
    ...enforcement.slice(0, 2), // Just a few for schema
  ];

  return (
    <div className="min-h-screen bg-background">
      <SEO 
        title="FAQ | Great Lakes Recovery Solutions - Common Questions Answered"
        description="Get answers to common questions about judgment recovery, enforcement process, costs, timeline, and how we collect court-awarded debts across Michigan, Indiana, Illinois, Wisconsin, and Minnesota."
        canonical="/faq"
        schemas={[
          organizationSchema,
          createFAQSchema(allFAQs),
          createBreadcrumbSchema([
            { name: "Home", item: "/", position: 1 },
            { name: "FAQ", item: "/faq", position: 2 }
          ])
        ]}
      />
      {/* Navigation */}
      <nav className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link to="/" className="text-xl font-bold text-foreground">
              Great Lakes Recovery Solutions
            </Link>
            <div className="hidden md:flex gap-6">
              <Link to="/about-us" className="text-muted-foreground hover:text-foreground transition-colors">
                About Us
              </Link>
              <Link to="/services-overview" className="text-muted-foreground hover:text-foreground transition-colors">
                Services
              </Link>
              <Link to="/industries-we-serve" className="text-muted-foreground hover:text-foreground transition-colors">
                Industries
              </Link>
              <Link to="/contact-us" className="text-muted-foreground hover:text-foreground transition-colors">
                Contact
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="bg-gradient-to-b from-primary/10 to-background py-16 md:py-24">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
            Got Questions About Judgment Recovery?
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto mb-8">
            Here's everything you need to know about how our process works, what it costs, and what you can expect.
          </p>
          <Link to="/contact-us">
            <Button size="lg" className="gap-2">
              Submit Your Judgment for Free Evaluation
              <ArrowRight className="h-5 w-5" />
            </Button>
          </Link>
        </div>
      </section>

      {/* FAQ Sections */}
      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4 max-w-4xl">
          {/* General Questions */}
          <div className="mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-6">General Questions</h2>
            <Accordion type="single" collapsible className="space-y-4">
              {generalQuestions.map((item, index) => (
                <AccordionItem key={index} value={`general-${index}`} className="border border-border rounded-lg px-6">
                  <AccordionTrigger className="text-left font-semibold text-foreground hover:text-primary">
                    {item.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground whitespace-pre-line">
                    {item.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>

          {/* Process & Timeline */}
          <div className="mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-6">Process & Timeline</h2>
            <Accordion type="single" collapsible className="space-y-4">
              {processTimeline.map((item, index) => (
                <AccordionItem key={index} value={`process-${index}`} className="border border-border rounded-lg px-6">
                  <AccordionTrigger className="text-left font-semibold text-foreground hover:text-primary">
                    {item.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground whitespace-pre-line">
                    {item.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>

          {/* Costs & Fees */}
          <div className="mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-6">Costs & Fees</h2>
            <Accordion type="single" collapsible className="space-y-4">
              {costsFees.map((item, index) => (
                <AccordionItem key={index} value={`costs-${index}`} className="border border-border rounded-lg px-6">
                  <AccordionTrigger className="text-left font-semibold text-foreground hover:text-primary">
                    {item.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground whitespace-pre-line">
                    {item.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>

          {/* Enforcement & Asset Discovery */}
          <div className="mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-6">Enforcement & Asset Discovery</h2>
            <Accordion type="single" collapsible className="space-y-4">
              {enforcement.map((item, index) => (
                <AccordionItem key={index} value={`enforcement-${index}`} className="border border-border rounded-lg px-6">
                  <AccordionTrigger className="text-left font-semibold text-foreground hover:text-primary">
                    {item.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground whitespace-pre-line">
                    {item.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>

          {/* Client Experience */}
          <div className="mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-6">Client Experience</h2>
            <Accordion type="single" collapsible className="space-y-4">
              {clientExperience.map((item, index) => (
                <AccordionItem key={index} value={`client-${index}`} className="border border-border rounded-lg px-6">
                  <AccordionTrigger className="text-left font-semibold text-foreground hover:text-primary">
                    {item.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground whitespace-pre-line">
                    {item.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>

          {/* Legal & Compliance */}
          <div className="mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-6">Legal & Compliance</h2>
            <Accordion type="single" collapsible className="space-y-4">
              {legalCompliance.map((item, index) => (
                <AccordionItem key={index} value={`legal-${index}`} className="border border-border rounded-lg px-6">
                  <AccordionTrigger className="text-left font-semibold text-foreground hover:text-primary">
                    {item.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground whitespace-pre-line">
                    {item.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>

          {/* Miscellaneous */}
          <div className="mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-6">Miscellaneous</h2>
            <Accordion type="single" collapsible className="space-y-4">
              {miscellaneous.map((item, index) => (
                <AccordionItem key={index} value={`misc-${index}`} className="border border-border rounded-lg px-6">
                  <AccordionTrigger className="text-left font-semibold text-foreground hover:text-primary">
                    {item.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground whitespace-pre-line">
                    {item.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-primary text-primary-foreground py-16 md:py-24">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Still Have Questions?
          </h2>
          <p className="text-lg md:text-xl mb-8 opacity-90 max-w-2xl mx-auto">
            We're here to help — and it costs nothing to ask.
          </p>
          <Link to="/contact-us">
            <Button size="lg" variant="secondary" className="gap-2">
              <Mail className="h-5 w-5" />
              Contact Us for a Free Case Review
            </Button>
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default FAQ;
