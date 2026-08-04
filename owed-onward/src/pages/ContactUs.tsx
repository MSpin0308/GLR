import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { 
  Phone, 
  Mail, 
  Clock, 
  MapPin,
  Send,
  CheckCircle2,
  Shield
} from "lucide-react";
import { Link } from "react-router-dom";
import { useState } from "react";
import Footer from "@/components/Footer";
import { z } from "zod";
import { useTracking } from "@/hooks/useTracking";
import { Navigation } from "@/components/Navigation";
import { SubmissionTypeNav } from "@/components/intake/SubmissionTypeNav";
import { useLeadSubmission } from "@/hooks/useLeadSubmission";
import { getAttributionData } from "@/lib/tracking";

const contactFormSchema = z.object({
  fullName: z.string().trim().min(2, "Name must be at least 2 characters").max(100, "Name must be less than 100 characters"),
  email: z.string().trim().email("Invalid email address").max(255, "Email must be less than 255 characters"),
  phone: z.string().trim().min(10, "Phone number must be at least 10 digits").max(20, "Phone number must be less than 20 characters"),
  state: z.string().min(1, "Please select a state"),
  judgmentAmount: z.string().optional(),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(2000, "Message must be less than 2000 characters")
});

export default function ContactUs() {
  useTracking("contact", "general");
  const { toast } = useToast();
  const { submitLead } = useLeadSubmission();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    state: "",
    judgmentAmount: "",
    message: ""
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrors({});

    try {
      // Validate form data
      const validatedData = contactFormSchema.parse(formData);
      
      // Get attribution data for tracking
      const attribution = getAttributionData("contact", "general");
      
      // Submit lead to database via edge function
      const response = await submitLead({
        full_name: validatedData.fullName,
        email: validatedData.email,
        phone: validatedData.phone,
        state: validatedData.state,
        judgment_amount: validatedData.judgmentAmount || undefined,
        case_details: validatedData.message,
        client_type: "general",
        page_path: "/contact-us",
        page_type: "contact",
        cta_id: "cta_form_contact_submit",
        ...attribution,
      });

      if (!response.success) {
        throw new Error(response.error || "Failed to submit lead");
      }
      
      toast({
        title: "Message Sent Successfully",
        description: "We'll review your case and respond within 1-2 business days.",
      });

      // Reset form
      setFormData({
        fullName: "",
        email: "",
        phone: "",
        state: "",
        judgmentAmount: "",
        message: ""
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        const fieldErrors: Record<string, string> = {};
        error.errors.forEach((err) => {
          if (err.path[0]) {
            fieldErrors[err.path[0].toString()] = err.message;
          }
        });
        setErrors(fieldErrors);
        
        toast({
          title: "Validation Error",
          description: "Please check the form for errors.",
          variant: "destructive"
        });
      } else {
        toast({
          title: "Submission Error",
          description: error instanceof Error ? error.message : "Failed to submit. Please try again.",
          variant: "destructive"
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const contactInfo = [
    {
      icon: Phone,
      label: "Phone",
      value: "(555) 555-5555",
      link: "tel:+15555555555"
    },
    {
      icon: Mail,
      label: "Email",
      value: "contact@judgmentrecoveryservices.com",
      link: "mailto:contact@judgmentrecoveryservices.com"
    },
    {
      icon: Clock,
      label: "Business Hours",
      value: "Monday–Friday, 9 AM – 5 PM (EST)",
      link: null
    },
    {
      icon: MapPin,
      label: "Coverage",
      value: "MI, IN, IL, WI, MN",
      link: null
    }
  ];

  const states = [
    { value: "MI", label: "Michigan" },
    { value: "IN", label: "Indiana" },
    { value: "IL", label: "Illinois" },
    { value: "WI", label: "Wisconsin" },
    { value: "MN", label: "Minnesota" }
  ];

  const faqs = [
    {
      q: "Is my information confidential?",
      a: "Absolutely. All case information is kept secure and protected under state and federal privacy laws."
    },
    {
      q: "Do I need to send original court paperwork?",
      a: "No. A clear PDF or scanned copy is sufficient to start."
    },
    {
      q: "What happens after I submit my judgment?",
      a: "We'll review it, confirm enforceability, and contact you to discuss recovery options — all free of charge."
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
              Free Case Evaluation
            </Badge>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 text-foreground">
              Let's Start Turning Your Judgment Into Real Money.
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              Contact us today for a free, no-obligation case review. Our team will evaluate your judgment and show you the fastest path to recovery.
            </p>
            <Button size="lg" className="text-lg" asChild>
              <a href="#contact-form" data-cta-id="cta_hero_contact_submit">Submit Your Judgment for Free Evaluation</a>
            </Button>

            <div className="mt-10 max-w-5xl mx-auto">
              <SubmissionTypeNav />
            </div>
          </div>
        </div>
      </section>

      {/* Contact Info Cards */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-3xl font-bold mb-12 text-center text-foreground">
              General Contact Information
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {contactInfo.map((info, index) => {
                const Icon = info.icon;
                return (
                  <Card key={index}>
                    <CardContent className="pt-6 text-center">
                      <div className="inline-flex p-3 rounded-lg bg-primary/10 text-primary mb-4">
                        <Icon className="w-6 h-6" />
                      </div>
                      <h3 className="font-semibold text-foreground mb-2">{info.label}</h3>
                      {info.link ? (
                        <a href={info.link} className="text-sm text-primary hover:underline">
                          {info.value}
                        </a>
                      ) : (
                        <p className="text-sm text-muted-foreground">{info.value}</p>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Contact Form Section */}
      <section id="contact-form" className="py-16 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold mb-4 text-foreground">
                Reach Out — We'll Review Your Judgment for Free
              </h2>
              <p className="text-muted-foreground">
                Submit your case details and we'll get back to you within 1-2 business days.
              </p>
            </div>

            <Card>
              <CardContent className="pt-8">
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Full Name */}
                  <div className="space-y-2">
                    <Label htmlFor="fullName">Full Name *</Label>
                    <Input
                      id="fullName"
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                      placeholder="John Doe"
                      className={errors.fullName ? "border-destructive" : ""}
                    />
                    {errors.fullName && (
                      <p className="text-sm text-destructive">{errors.fullName}</p>
                    )}
                  </div>

                  {/* Email */}
                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address *</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="john@example.com"
                      className={errors.email ? "border-destructive" : ""}
                    />
                    {errors.email && (
                      <p className="text-sm text-destructive">{errors.email}</p>
                    )}
                  </div>

                  {/* Phone */}
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number *</Label>
                    <Input
                      id="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="(555) 555-5555"
                      className={errors.phone ? "border-destructive" : ""}
                    />
                    {errors.phone && (
                      <p className="text-sm text-destructive">{errors.phone}</p>
                    )}
                  </div>

                  {/* State */}
                  <div className="space-y-2">
                    <Label htmlFor="state">State of Judgment *</Label>
                    <Select
                      value={formData.state}
                      onValueChange={(value) => setFormData({ ...formData, state: value })}
                    >
                      <SelectTrigger className={errors.state ? "border-destructive" : ""}>
                        <SelectValue placeholder="Select a state" />
                      </SelectTrigger>
                      <SelectContent className="bg-background z-50">
                        {states.map((state) => (
                          <SelectItem key={state.value} value={state.value}>
                            {state.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.state && (
                      <p className="text-sm text-destructive">{errors.state}</p>
                    )}
                  </div>

                  {/* Judgment Amount (Optional) */}
                  <div className="space-y-2">
                    <Label htmlFor="judgmentAmount">Judgment Amount (Optional)</Label>
                    <Input
                      id="judgmentAmount"
                      type="text"
                      value={formData.judgmentAmount}
                      onChange={(e) => setFormData({ ...formData, judgmentAmount: e.target.value })}
                      placeholder="$10,000"
                    />
                  </div>

                  {/* Message */}
                  <div className="space-y-2">
                    <Label htmlFor="message">Message / Case Details *</Label>
                    <Textarea
                      id="message"
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      placeholder="Please provide details about your judgment, debtor information, or any questions you have..."
                      rows={6}
                      className={errors.message ? "border-destructive" : ""}
                    />
                    {errors.message && (
                      <p className="text-sm text-destructive">{errors.message}</p>
                    )}
                  </div>

                  {/* Privacy & Legal Acceptance */}
                  <Alert>
                    <Shield className="w-4 h-4" />
                    <AlertDescription className="text-sm">
                      By submitting this form, you agree to our{" "}
                      <Link to="/legal/privacy-policy" className="underline hover:text-primary" target="_blank">
                        Privacy Policy
                      </Link>
                      . Your information is protected under state and federal privacy laws.
                    </AlertDescription>
                  </Alert>

                  {/* Submit Button */}
                  <Button type="submit" size="lg" className="w-full" disabled={isSubmitting} data-cta-id="cta_form_contact_submit">
                    {isSubmitting ? (
                      "Submitting..."
                    ) : (
                      <>
                        <Send className="w-4 h-4 mr-2" />
                        Request Free Evaluation
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Alternate Contact Options */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-3xl font-bold mb-6 text-foreground">
              Prefer to Get Started Right Away?
            </h2>
            <p className="text-lg text-muted-foreground mb-6">
              You can upload your judgment documents securely through your client portal or email them directly to:
            </p>
            <div className="inline-flex items-center gap-2 p-4 bg-muted rounded-lg">
              <Mail className="w-5 h-5 text-primary" />
              <a href="mailto:submissions@judgmentrecoveryservices.com" className="text-lg font-semibold text-primary hover:underline">
                submissions@judgmentrecoveryservices.com
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Response Guarantee */}
      <section className="py-16 bg-primary text-primary-foreground">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-3xl font-bold mb-6">Quick Response Guarantee</h2>
            <p className="text-xl mb-8 text-primary-foreground/90">
              We respond to all case submissions within 1–2 business days.
            </p>
            <div className="grid md:grid-cols-3 gap-6 text-left">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 shrink-0 mt-1" />
                <div>
                  <h3 className="font-semibold mb-1">Confirmation Email</h3>
                  <p className="text-sm text-primary-foreground/80">Immediate acknowledgment of your submission</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 shrink-0 mt-1" />
                <div>
                  <h3 className="font-semibold mb-1">Case Review Timeline</h3>
                  <p className="text-sm text-primary-foreground/80">Estimated recovery timeline and options</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 shrink-0 mt-1" />
                <div>
                  <h3 className="font-semibold mb-1">Assigned Specialist</h3>
                  <p className="text-sm text-primary-foreground/80">Dedicated recovery expert once accepted</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto">
            <h2 className="text-3xl font-bold mb-12 text-center text-foreground">
              Common Contact Questions
            </h2>
            <Accordion type="single" collapsible className="space-y-4">
              {faqs.map((faq, index) => (
                <AccordionItem key={index} value={`faq-${index}`} className="border rounded-lg px-4 bg-background">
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

      {/* Final CTA */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6 text-foreground">
            Ready to Begin Your Recovery?
          </h2>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Submit your judgment today and let our enforcement team do the rest — no upfront fees, no risk.
          </p>
          <Button size="lg" className="text-lg" asChild>
            <a href="#contact-form">Submit Your Judgment Now</a>
          </Button>
        </div>
      </section>

      <Footer />
    </div>
  );
}