import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ArrowRight, CheckCircle2, Package, Shield, HelpCircle, Building2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import Footer from "@/components/Footer";
import { Navigation } from "@/components/Navigation";
import { SubmissionTypeNav } from "@/components/intake/SubmissionTypeNav";
import { useTracking } from "@/hooks/useTracking";
import { getAttributionData, trackFormView } from "@/lib/tracking";
import { supabase } from "@/integrations/supabase/client";
import { ScreeningQuestions } from "@/components/intake/ScreeningQuestions";
import { ClientTypeQuestions } from "@/components/intake/ClientTypeQuestions";
import { TermsAgreementCheckbox } from "@/components/intake/TermsAgreementCheckbox";

const bulkSubmissionSchema = z.object({
  fullName: z.string().trim().min(2, "Full name required").max(100),
  email: z.string().trim().email("Valid email required").max(255),
  phone: z.string().trim().min(10, "Valid phone required").max(20),
  state: z.enum(["MI", "IN", "IL", "WI", "MN"], { required_error: "Select a state" }),
  clientType: z.string().optional(),
  estimatedCaseCount: z.number().min(1, "Must have at least 1 case").max(10000),
  totalJudgmentValue: z.string().optional(),
  caseDetails: z.string().trim().max(2000).optional(),
  preferredContactMethod: z.enum(["email", "phone", "either"]),
});

type BulkSubmissionForm = z.infer<typeof bulkSubmissionSchema>;

export default function BulkCaseSubmission() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { trackCTA } = useTracking('bulk_submission', '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  useEffect(() => {
    trackFormView();
  }, []);

  const [formData, setFormData] = useState<Partial<BulkSubmissionForm>>({
    fullName: "",
    email: "",
    phone: "",
    state: undefined,
    clientType: "",
    estimatedCaseCount: undefined,
    totalJudgmentValue: "",
    caseDetails: "",
    preferredContactMethod: "email",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  // Screening questions state
  const [screeningAnswers, setScreeningAnswers] = useState({
    knowsDebtorAddress: "",
    knowsDebtorEmployer: "",
    debtorBankruptcyStatus: "",
    previousCollectionAttempts: false,
  });

  // Client type answers state
  const [clientTypeAnswers, setClientTypeAnswers] = useState<Record<string, string>>({});

  // Terms agreement state
  const [termsAccepted, setTermsAccepted] = useState(false);

  const handleInputChange = (field: keyof BulkSubmissionForm, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrors({});

    // Check terms acceptance first
    if (!termsAccepted) {
      setErrors({ terms: "You must agree to the terms before submitting" });
      toast({
        title: "Terms Required",
        description: "Please agree to the Terms of Service, Privacy Policy, and Data Processing Addendum",
        variant: "destructive",
      });
      setIsSubmitting(false);
      return;
    }

    try {
      const validationData = {
        ...formData,
        state: formData.state as "MI" | "IN" | "IL" | "WI" | "MN" | undefined,
        estimatedCaseCount: formData.estimatedCaseCount ? Number(formData.estimatedCaseCount) : 0,
        preferredContactMethod: (formData.preferredContactMethod || "email") as "email" | "phone" | "either",
      };

      const result = bulkSubmissionSchema.safeParse(validationData);

      if (!result.success) {
        const fieldErrors: Record<string, string> = {};
        result.error.errors.forEach((err) => {
          if (err.path[0]) {
            fieldErrors[err.path[0] as string] = err.message;
          }
        });
        setErrors(fieldErrors);
        toast({
          title: "Validation Error",
          description: "Please check the form for errors",
          variant: "destructive",
        });
        setIsSubmitting(false);
        return;
      }

      const attribution = getAttributionData('bulk_submission', '');

      const { error } = await supabase
        .from('bulk_case_submissions')
        .insert([{
          full_name: formData.fullName,
          email: formData.email,
          phone: formData.phone,
          state: formData.state,
          client_type: clientTypeAnswers.business_type || clientTypeAnswers.submitter_type || formData.clientType,
          estimated_case_count: formData.estimatedCaseCount,
          total_judgment_value: formData.totalJudgmentValue,
          case_details: formData.caseDetails,
          preferred_contact_method: formData.preferredContactMethod,
          knows_debtor_address: screeningAnswers.knowsDebtorAddress || null,
          knows_debtor_employer: screeningAnswers.knowsDebtorEmployer || null,
          debtor_bankruptcy_status: screeningAnswers.debtorBankruptcyStatus || null,
          previous_collection_attempts: screeningAnswers.previousCollectionAttempts,
          industry_specific_answers: clientTypeAnswers,
          status: 'new',
          ...attribution,
        }]);

      if (error) {
        console.error('Submission error:', error);
        throw error;
      }

      setIsSubmitted(true);
      toast({
        title: "Submission Received",
        description: "We'll contact you within one business day to discuss your bulk submission.",
      });

      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      console.error("Submission error:", error);
      toast({
        title: "Submission Failed",
        description: "Please try again or contact us directly.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />

        <section className="py-16 md:py-24">
          <div className="container mx-auto px-4 max-w-3xl text-center">
            <div className="mb-8 flex justify-center">
              <div className="rounded-full bg-primary/10 p-6">
                <CheckCircle2 className="h-16 w-16 text-primary" />
              </div>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-6">
              Thank You — We've Received Your Bulk Submission
            </h1>
            <p className="text-lg text-muted-foreground mb-8">
              A recovery specialist will contact you within one business day to discuss your cases and next steps.
            </p>

            <Card className="mb-8 text-left">
              <CardContent className="pt-6">
                <h3 className="font-semibold text-foreground mb-4">What to Expect:</h3>
                <ul className="space-y-3 text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                    <span>Confirmation email with reference number</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                    <span>Discussion of bulk processing options and pricing</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                    <span>Streamlined onboarding for multiple cases</span>
                  </li>
                </ul>
              </CardContent>
            </Card>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" variant="outline" onClick={() => navigate("/")}>
                Return to Home
              </Button>
              <Button size="lg" variant="secondary" onClick={() => navigate("/how-it-works")}>
                Learn About Our Process
              </Button>
            </div>
          </div>
        </section>

        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />

      <section className="bg-gradient-to-b from-primary/10 to-background py-16 md:py-24">
        <div className="container mx-auto px-4 text-center">
          <div className="mb-6 flex justify-center">
            <div className="rounded-full bg-primary/10 p-4">
              <Package className="h-12 w-12 text-primary" />
            </div>
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
            Submit Multiple Cases — Bulk Processing Available
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto">
            Have multiple judgments to recover? We offer streamlined onboarding and specialized pricing for bulk submissions.
          </p>

          <div className="mt-8 max-w-5xl mx-auto">
            <SubmissionTypeNav />
          </div>
        </div>
      </section>

      {/* Sign Up CTA - Pre-Form */}
      <section className="py-12 bg-gradient-to-br from-primary/10 to-accent/10">
        <div className="container mx-auto px-4 max-w-3xl text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4">
            Ready to Get Started?
          </h2>
          <p className="text-lg text-muted-foreground mb-6">
            Skip the review process and create your account now for instant access to your secure client portal.
          </p>
          <Button size="lg" asChild className="bg-gradient-to-r from-primary to-primary-light mb-3">
            <Link to="/auth" data-cta-id="cta_bulk_preform_signup">
              Sign Up Now - It's Free <ArrowRight className="ml-2 h-5 w-5" />
            </Link>
          </Button>
          <p className="text-sm text-muted-foreground">
            You can submit your cases after creating an account.
          </p>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4 max-w-3xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Tell Us About Your Cases
            </h2>
            <p className="text-lg text-muted-foreground">
              Complete this form and we'll contact you to discuss bulk processing options.
            </p>
          </div>

          <Card>
            <CardContent className="pt-6">
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <Label htmlFor="fullName">
                    Full Name <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="fullName"
                    value={formData.fullName}
                    onChange={(e) => handleInputChange("fullName", e.target.value)}
                    placeholder="John Doe"
                    className={errors.fullName ? "border-destructive" : ""}
                  />
                  {errors.fullName && <p className="text-sm text-destructive mt-1">{errors.fullName}</p>}
                </div>

                <div>
                  <Label htmlFor="email">
                    Email Address <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleInputChange("email", e.target.value)}
                    placeholder="john@example.com"
                    className={errors.email ? "border-destructive" : ""}
                  />
                  {errors.email && <p className="text-sm text-destructive mt-1">{errors.email}</p>}
                </div>

                <div>
                  <Label htmlFor="phone">
                    Phone Number <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => handleInputChange("phone", e.target.value)}
                    placeholder="(555) 123-4567"
                    className={errors.phone ? "border-destructive" : ""}
                  />
                  {errors.phone && <p className="text-sm text-destructive mt-1">{errors.phone}</p>}
                </div>

                <div>
                  <Label htmlFor="state">
                    Primary State <span className="text-destructive">*</span>
                  </Label>
                  <Select value={formData.state} onValueChange={(value) => handleInputChange("state", value)}>
                    <SelectTrigger className={errors.state ? "border-destructive" : ""}>
                      <SelectValue placeholder="Select state" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="MI">Michigan</SelectItem>
                      <SelectItem value="IN">Indiana</SelectItem>
                      <SelectItem value="IL">Illinois</SelectItem>
                      <SelectItem value="WI">Wisconsin</SelectItem>
                      <SelectItem value="MN">Minnesota</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.state && <p className="text-sm text-destructive mt-1">{errors.state}</p>}
                </div>

                {/* Client Type Questions - Replace simple dropdown */}
                <div className="border-t pt-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Building2 className="h-5 w-5 text-primary" />
                    <h3 className="font-semibold text-foreground">About You / Your Organization</h3>
                  </div>
                  <ClientTypeQuestions
                    answers={clientTypeAnswers}
                    onChange={setClientTypeAnswers}
                  />
                </div>

                <div>
                  <Label htmlFor="estimatedCaseCount">
                    Estimated Number of Cases <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="estimatedCaseCount"
                    type="number"
                    min="1"
                    value={formData.estimatedCaseCount || ""}
                    onChange={(e) => handleInputChange("estimatedCaseCount", parseInt(e.target.value) || 0)}
                    placeholder="e.g., 25"
                    className={errors.estimatedCaseCount ? "border-destructive" : ""}
                  />
                  {errors.estimatedCaseCount && (
                    <p className="text-sm text-destructive mt-1">{errors.estimatedCaseCount}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="totalJudgmentValue">Total Judgment Value (Optional)</Label>
                  <Input
                    id="totalJudgmentValue"
                    value={formData.totalJudgmentValue}
                    onChange={(e) => handleInputChange("totalJudgmentValue", e.target.value)}
                    placeholder="e.g., $500,000"
                  />
                </div>

                {/* Screening Questions */}
                <div className="border-t pt-6">
                  <div className="flex items-center gap-2 mb-4">
                    <HelpCircle className="h-5 w-5 text-primary" />
                    <h3 className="font-semibold text-foreground">Quick Questions (Helps us evaluate your cases faster)</h3>
                  </div>
                  <ScreeningQuestions
                    values={screeningAnswers}
                    onChange={setScreeningAnswers}
                    isMultiple={true}
                  />
                </div>

                <div>
                  <Label htmlFor="caseDetails">Additional Details (Optional)</Label>
                  <Textarea
                    id="caseDetails"
                    value={formData.caseDetails}
                    onChange={(e) => handleInputChange("caseDetails", e.target.value)}
                    placeholder="Tell us about your cases, any special circumstances, or questions..."
                    rows={4}
                    maxLength={2000}
                  />
                </div>

                <div>
                  <Label>Preferred Contact Method <span className="text-destructive">*</span></Label>
                  <RadioGroup
                    value={formData.preferredContactMethod}
                    onValueChange={(value) => handleInputChange("preferredContactMethod", value)}
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="email" id="email-contact" />
                      <Label htmlFor="email-contact" className="font-normal">Email</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="phone" id="phone-contact" />
                      <Label htmlFor="phone-contact" className="font-normal">Phone</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="either" id="either-contact" />
                      <Label htmlFor="either-contact" className="font-normal">Either</Label>
                    </div>
                  </RadioGroup>
                </div>

                {/* Legal Acceptance Checkbox */}
                <TermsAgreementCheckbox
                  checked={termsAccepted}
                  onCheckedChange={setTermsAccepted}
                  error={errors.terms}
                />

                <Button type="submit" size="lg" className="w-full gap-2" disabled={isSubmitting}>
                  {isSubmitting ? "Submitting..." : "Submit Bulk Request"}
                  <ArrowRight className="h-5 w-5" />
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Secondary CTA */}
      <section className="py-16 bg-gradient-to-b from-background to-primary/5">
        <div className="container mx-auto px-4 text-center max-w-3xl">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Submit Cases Regularly?
          </h2>
          <p className="text-lg text-muted-foreground mb-8">
            Streamline your process with a Master Agreement — simplified Schedule A add-ons for recurring judgments.
          </p>
          <Link to="/become-a-partner">
            <Button size="lg" variant="outline" className="gap-2" data-cta-id="bulk_form_bottom_partner">
              Learn About Partner Program
              <ArrowRight className="h-5 w-5" />
            </Button>
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
