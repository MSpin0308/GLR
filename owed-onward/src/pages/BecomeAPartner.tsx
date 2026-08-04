import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ArrowRight, CheckCircle2, Handshake, TrendingUp, Clock, Shield } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import Footer from "@/components/Footer";
import { Navigation } from "@/components/Navigation";
import { SubmissionTypeNav } from "@/components/intake/SubmissionTypeNav";
import { useTracking } from "@/hooks/useTracking";
import { getAttributionData, trackFormView } from "@/lib/tracking";
import { supabase } from "@/integrations/supabase/client";
import { IndustrySpecificQuestions, getVolumeFollowUpLabel } from "@/components/partner/IndustrySpecificQuestions";
import { TermsAgreementCheckbox } from "@/components/intake/TermsAgreementCheckbox";

const referenceSchema = z.object({
  name: z.string().min(2, "Name required"),
  company: z.string().min(2, "Company required"),
  phone: z.string().min(10, "Phone required"),
  email: z.string().email("Valid email required"),
  relationship: z.string().min(2, "Relationship required"),
});

const partnerApplicationSchema = z.object({
  fullName: z.string().trim().min(2, "Full name required").max(100),
  email: z.string().trim().email("Valid email required").max(255),
  phone: z.string().trim().min(10, "Valid phone required").max(20),
  companyName: z.string().trim().min(2, "Company name required").max(200),
  state: z.enum(["MI", "IN", "IL", "WI", "MN"], { required_error: "Select a state" }),
  businessType: z.string().min(1, "Business type required"),
  hasOwnJudgments: z.enum(["yes", "no", "both"], { required_error: "Please select" }),
  estimatedVolume: z.string().min(1, "Volume estimate required"),
  estimatedValue: z.string().optional(),
  businessWebsite: z.string().url("Valid URL required").optional().or(z.literal("")),
  yearsInBusiness: z.string().optional(),
  businessEIN: z.string().optional(),
  professionalLicenseNumber: z.string().optional(),
  professionalLicenseState: z.string().optional(),
  estimatedAnnualVolume: z.string().optional(),
  references: z.array(referenceSchema).optional(),
  additionalDetails: z.string().trim().max(2000).optional(),
  preferredContactMethod: z.enum(["email", "phone", "either"]),
});

type PartnerApplicationForm = z.infer<typeof partnerApplicationSchema>;

export default function BecomeAPartner() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { trackCTA } = useTracking('partner_application', '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  useEffect(() => {
    trackFormView();
  }, []);

  const [formData, setFormData] = useState<Partial<PartnerApplicationForm>>({
    fullName: "",
    email: "",
    phone: "",
    companyName: "",
    state: undefined,
    businessType: "",
    hasOwnJudgments: undefined,
    estimatedVolume: "",
    estimatedValue: "",
    businessWebsite: "",
    yearsInBusiness: "",
    businessEIN: "",
    professionalLicenseNumber: "",
    professionalLicenseState: "",
    estimatedAnnualVolume: "",
    references: [],
    additionalDetails: "",
    preferredContactMethod: "email",
  });
  const [estimatedCaseCount, setEstimatedCaseCount] = useState<string>("");
  const [industryAnswers, setIndustryAnswers] = useState<Record<string, string>>({});
  const [partnerTypeInterest, setPartnerTypeInterest] = useState<string>("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [termsAccepted, setTermsAccepted] = useState(false);
  const debug = import.meta.env.DEV;

  const handleInputChange = (field: keyof PartnerApplicationForm, value: string) => {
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
        preferredContactMethod: (formData.preferredContactMethod || "email") as "email" | "phone" | "either",
      };

      const result = partnerApplicationSchema.safeParse(validationData);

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

      const attribution = getAttributionData('partner_application', '');

      // Insert as bulk submission with enhanced fields
      const { data: submission, error: insertError } = await supabase
        .from('bulk_case_submissions')
        .insert([{
          full_name: formData.fullName,
          email: formData.email,
          phone: formData.phone,
          state: formData.state,
          client_type: formData.businessType,
          estimated_case_count: parseInt(estimatedCaseCount || '0'),
          total_judgment_value: formData.estimatedValue || 'Unknown',
          case_details: `Company: ${formData.companyName}`,
          business_website: formData.businessWebsite || null,
          years_in_business: formData.yearsInBusiness || null,
          business_ein: formData.businessEIN || null,
          professional_license_number: formData.professionalLicenseNumber || null,
          professional_license_state: formData.professionalLicenseState || null,
          estimated_annual_volume: formData.estimatedVolume || null,
          business_references: formData.references || null,
          partner_type_interest: partnerTypeInterest || null,
          has_own_judgments: formData.hasOwnJudgments || null,
          additional_details: formData.additionalDetails || null,
          notes: null,
          status: 'pending',
          application_source: 'website',
          preferred_contact_method: formData.preferredContactMethod,
          industry_specific_answers: Object.keys(industryAnswers).length > 0 ? industryAnswers : null,
          ...attribution
        }])
        .select()
        .single();

      if (insertError) throw insertError;

      // Trigger verification
      if (submission?.id) {
        const { error: verifyError } = await supabase.functions.invoke('verify-partner-application', {
          body: { applicationId: submission.id }
        });

        if (verifyError) {
          console.error('Verification error:', verifyError);
          // Don't fail the submission, just log the error
        }
      }

      trackCTA('partner_application_submit');
      setIsSubmitted(true);
      toast({
        title: "Application Submitted!",
        description: "We'll review your partnership application and contact you within 1-2 business days.",
      });
    } catch (error) {
      console.error("Error submitting partner application:", error);
      toast({
        title: "Submission Failed",
        description: "An error occurred. Please try again or contact us directly.",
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
              Thank You — Your Partnership Application Has Been Received.
            </h1>
            <p className="text-lg text-muted-foreground mb-8">
              Our team will review your application and contact you within 1-2 business days to discuss your partnership agreement.
            </p>

            <Card className="mb-8 text-left">
              <CardContent className="pt-6">
                <h3 className="font-semibold text-foreground mb-4">What Happens Next:</h3>
                <ul className="space-y-3 text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                    <span>Partnership specialist will review your application</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                    <span>Schedule consultation call to discuss volume and pricing</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                    <span>Prepare Master Agreement tailored to your needs</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                    <span>Once signed, begin submitting cases with streamlined Schedule A process</span>
                  </li>
                </ul>
              </CardContent>
            </Card>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/">
                <Button size="lg" variant="outline">
                  Return to Home
                </Button>
              </Link>
              <Link to="/how-it-works">
                <Button size="lg" variant="secondary">
                  Learn About Our Process
                </Button>
              </Link>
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

      {/* Hero */}
      <section className="bg-gradient-to-b from-primary/10 to-background py-16 md:py-24">
        <div className="container mx-auto px-4 text-center">
          <div className="mb-6 flex justify-center">
            <div className="rounded-full bg-primary/10 p-4">
              <Handshake className="h-12 w-12 text-primary" />
            </div>
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
            Become a Partner Organization
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto mb-8">
            For businesses with recurring judgment recovery needs — streamlined master agreements and dedicated partnership support.
          </p>

          <div className="max-w-5xl mx-auto">
            <SubmissionTypeNav />
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-16 bg-card">
        <div className="container mx-auto px-4 max-w-5xl">
          <h2 className="text-3xl font-bold text-foreground text-center mb-12">
            Partner Program Benefits
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <div className="rounded-full bg-primary/10 p-3 shrink-0">
                    <TrendingUp className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground mb-2">Volume-Based Pricing</h3>
                    <p className="text-muted-foreground">Competitive commission rates for high-volume partners</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <div className="rounded-full bg-primary/10 p-3 shrink-0">
                    <Clock className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground mb-2">Streamlined Process</h3>
                    <p className="text-muted-foreground">Simple Schedule A add-ons for each batch — no repeated paperwork</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <div className="rounded-full bg-primary/10 p-3 shrink-0">
                    <Handshake className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground mb-2">Dedicated Account Manager</h3>
                    <p className="text-muted-foreground">Priority support with a dedicated point of contact</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <div className="rounded-full bg-primary/10 p-3 shrink-0">
                    <Shield className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground mb-2">Master Agreement Protection</h3>
                    <p className="text-muted-foreground">One comprehensive agreement covers all your cases</p>
                  </div>
                </div>
              </CardContent>
            </Card>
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
            <Link to="/auth" data-cta-id="cta_partner_preform_signup">
              Sign Up Now - It's Free <ArrowRight className="ml-2 h-5 w-5" />
            </Link>
          </Button>
          <p className="text-sm text-muted-foreground">
            You can complete your partnership application after creating an account.
          </p>
        </div>
      </section>

      {/* Application Form */}
      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4 max-w-3xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Apply for Partnership
            </h2>
            <p className="text-lg text-muted-foreground">
              Complete this form and we'll contact you to discuss your partnership agreement.
            </p>
          </div>

          <Card>
            <CardContent className="pt-6">
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Partner Type Selection */}
                <div className="bg-gradient-to-br from-primary/5 to-accent/5 p-6 rounded-lg border border-primary/20">
                  <Label className="text-lg font-semibold mb-4 block">
                    What type of partnership are you interested in? <span className="text-destructive">*</span>
                  </Label>
                  <RadioGroup
                    value={partnerTypeInterest}
                    onValueChange={setPartnerTypeInterest}
                    className="space-y-3"
                  >
                    <div className="flex items-start space-x-3 p-3 rounded-lg border bg-background hover:border-primary/50 transition-colors">
                      <RadioGroupItem value="client" id="partner-client" className="mt-1" />
                      <div>
                        <Label htmlFor="partner-client" className="font-medium cursor-pointer">Client Partner</Label>
                        <p className="text-sm text-muted-foreground">I have judgments to submit regularly and want volume-based pricing</p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-3 p-3 rounded-lg border bg-background hover:border-primary/50 transition-colors">
                      <RadioGroupItem value="referral" id="partner-referral" className="mt-1" />
                      <div>
                        <Label htmlFor="partner-referral" className="font-medium cursor-pointer">Referral Partner</Label>
                        <p className="text-sm text-muted-foreground">I want to refer clients and earn commissions on recovered judgments</p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-3 p-3 rounded-lg border bg-background hover:border-primary/50 transition-colors">
                      <RadioGroupItem value="both" id="partner-both" className="mt-1" />
                      <div>
                        <Label htmlFor="partner-both" className="font-medium cursor-pointer">Both</Label>
                        <p className="text-sm text-muted-foreground">I have my own judgments AND want to refer others for commissions</p>
                      </div>
                    </div>
                  </RadioGroup>
                  {!partnerTypeInterest && errors.partnerType && (
                    <p className="text-sm text-destructive mt-2">{errors.partnerType}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="companyName">
                    Company/Organization Name <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="companyName"
                    value={formData.companyName}
                    onChange={(e) => handleInputChange("companyName", e.target.value)}
                    placeholder="ABC Law Firm"
                    className={errors.companyName ? "border-destructive" : ""}
                  />
                  {errors.companyName && <p className="text-sm text-destructive mt-1">{errors.companyName}</p>}
                </div>

                <div>
                  <Label htmlFor="fullName">
                    Contact Person Name <span className="text-destructive">*</span>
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
                <Label htmlFor="hasOwnJudgments">
                  Do you have your own judgments to submit? <span className="text-destructive">*</span>
                </Label>
                <Select onValueChange={(value) => handleInputChange("hasOwnJudgments", value)} value={formData.hasOwnJudgments}>
                  <SelectTrigger id="hasOwnJudgments">
                    <SelectValue placeholder="Select option" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="yes">Yes - I have my own judgments</SelectItem>
                    <SelectItem value="no">No - I only want to refer others</SelectItem>
                    <SelectItem value="both">Both - I have judgments AND want to refer</SelectItem>
                  </SelectContent>
                </Select>
                {errors.hasOwnJudgments && <p className="text-sm text-destructive mt-1">{errors.hasOwnJudgments}</p>}
                <p className="text-xs text-muted-foreground mt-1">
                  {formData.hasOwnJudgments === 'yes' && 'You\'ll sign a Master Agreement for your cases'}
                  {formData.hasOwnJudgments === 'no' && 'You\'ll sign a Referral Agreement to earn referral commissions'}
                  {formData.hasOwnJudgments === 'both' && 'You\'ll sign both Master Agreement and Referral Agreement'}
                </p>
              </div>

              <div>
                  <Label htmlFor="state">
                    Primary State <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={formData.state || undefined}
                    onValueChange={(value) => handleInputChange("state", value)}
                  >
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

                <div>
                  <Label htmlFor="businessType">
                    Business Type <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={formData.businessType || undefined}
                    onValueChange={(value) => {
                      if (debug) console.log('[BecomeAPartner] businessType:', value);
                      handleInputChange("businessType", value);
                      setIndustryAnswers({});
                    }}
                  >
                    <SelectTrigger className={errors.businessType ? "border-destructive" : ""}>
                      <SelectValue placeholder="Select business type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="law_firm">Law Firm / Attorney</SelectItem>
                      <SelectItem value="landlord">Landlord / Property Owner</SelectItem>
                      <SelectItem value="property_management">Property Management Company</SelectItem>
                      <SelectItem value="medical">Medical / Healthcare</SelectItem>
                      <SelectItem value="contractor">Contractor / Construction</SelectItem>
                      <SelectItem value="lender">Bank / Lender</SelectItem>
                      <SelectItem value="small_business">Small Business</SelectItem>
                      <SelectItem value="government">Government Entity</SelectItem>
                      <SelectItem value="judgment_investor">Judgment Investor</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.businessType && <p className="text-sm text-destructive mt-1">{errors.businessType}</p>}
                </div>

                {/* Industry-Specific Questions - Show right after business type */}
                {formData.businessType && (
                  <IndustrySpecificQuestions
                    businessType={formData.businessType}
                    answers={industryAnswers}
                    onChange={setIndustryAnswers}
                  />
                )}

                <div className="space-y-3">
                  <div>
                    <Label htmlFor="estimatedVolume">
                      Estimated Volume <span className="text-destructive">*</span>
                    </Label>
                    <Select
                      value={formData.estimatedVolume || undefined}
                      onValueChange={(value) => {
                        if (debug) console.log('[BecomeAPartner] estimatedVolume:', value);
                        handleInputChange("estimatedVolume", value);
                        setEstimatedCaseCount(""); // Reset count when category changes
                      }}
                    >
                      <SelectTrigger className={errors.estimatedVolume ? "border-destructive" : ""}>
                        <SelectValue placeholder="Select estimated volume" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="recurring_monthly">Recurring - Multiple Cases Per Month</SelectItem>
                        <SelectItem value="recurring_quarterly">Recurring - Multiple Cases Per Quarter</SelectItem>
                        <SelectItem value="high_volume_annual">High Volume - 50+ Cases Per Year</SelectItem>
                        <SelectItem value="ongoing_relationship">Ongoing Relationship - Continuous Flow</SelectItem>
                      </SelectContent>
                    </Select>
                    {errors.estimatedVolume && <p className="text-sm text-destructive mt-1">{errors.estimatedVolume}</p>}
                    {debug && (
                      <p className="text-xs text-muted-foreground mt-2">
                        Debug — businessType: {String(formData.businessType || '')} | estimatedVolume: {String(formData.estimatedVolume || '')}
                      </p>
                    )}
                  </div>

                  {/* Conditional follow-up for case count */}
                  {formData.estimatedVolume && getVolumeFollowUpLabel(formData.estimatedVolume) && (
                    <div>
                      <Label htmlFor="estimatedCaseCount">
                        {getVolumeFollowUpLabel(formData.estimatedVolume)}
                      </Label>
                      <Input
                        id="estimatedCaseCount"
                        type="number"
                        min="1"
                        value={estimatedCaseCount}
                        onChange={(e) => setEstimatedCaseCount(e.target.value)}
                        placeholder="Enter number"
                        className="max-w-[200px]"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <Label htmlFor="estimatedValue">
                    Estimated Total Annual Judgment Value (Optional)
                  </Label>
                  <Input
                    id="estimatedValue"
                    value={formData.estimatedValue}
                    onChange={(e) => handleInputChange("estimatedValue", e.target.value)}
                    placeholder="$500,000"
                  />
                  <p className="text-sm text-muted-foreground mt-1">Approximate total value of judgments per year</p>
                </div>

                {/* Enhanced Verification Fields */}
                <div className="border-t border-border pt-6 mt-2">
                  <h3 className="text-lg font-semibold text-foreground mb-4">Business Verification (Optional but Recommended)</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Providing these details helps us verify your business faster and may qualify you for expedited approval.
                  </p>
                  
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="businessWebsite">Business Website</Label>
                      <Input
                        id="businessWebsite"
                        type="url"
                        value={formData.businessWebsite}
                        onChange={(e) => handleInputChange("businessWebsite", e.target.value)}
                        placeholder="https://yourcompany.com"
                      />
                    </div>

                    <div>
                      <Label htmlFor="yearsInBusiness">Years in Business</Label>
                      <Select
                        value={formData.yearsInBusiness}
                        onValueChange={(value) => handleInputChange("yearsInBusiness", value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select years" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="0-1">Less than 1 year</SelectItem>
                          <SelectItem value="1-3">1-3 years</SelectItem>
                          <SelectItem value="3-5">3-5 years</SelectItem>
                          <SelectItem value="5-10">5-10 years</SelectItem>
                          <SelectItem value="10+">10+ years</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="businessEIN">Business EIN (Tax ID)</Label>
                      <Input
                        id="businessEIN"
                        value={formData.businessEIN}
                        onChange={(e) => handleInputChange("businessEIN", e.target.value)}
                        placeholder="12-3456789"
                        maxLength={10}
                      />
                      <p className="text-xs text-muted-foreground mt-1">Optional: Helps verify your business registration</p>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="professionalLicenseNumber">Professional License Number</Label>
                        <Input
                          id="professionalLicenseNumber"
                          value={formData.professionalLicenseNumber}
                          onChange={(e) => handleInputChange("professionalLicenseNumber", e.target.value)}
                          placeholder="P123456"
                        />
                      </div>
                      <div>
                        <Label htmlFor="professionalLicenseState">License State</Label>
                        <Select
                          value={formData.professionalLicenseState}
                          onValueChange={(value) => handleInputChange("professionalLicenseState", value)}
                        >
                          <SelectTrigger>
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
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <Label htmlFor="additionalDetails">Additional Details</Label>
                  <Textarea
                    id="additionalDetails"
                    value={formData.additionalDetails}
                    onChange={(e) => handleInputChange("additionalDetails", e.target.value)}
                    placeholder="Tell us about your organization and judgment recovery needs..."
                    rows={5}
                    className={errors.additionalDetails ? "border-destructive" : ""}
                  />
                  {errors.additionalDetails && <p className="text-sm text-destructive mt-1">{errors.additionalDetails}</p>}
                </div>

                <div>
                  <Label htmlFor="preferredContactMethod">
                    Preferred Contact Method <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={formData.preferredContactMethod}
                    onValueChange={(value) => handleInputChange("preferredContactMethod", value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="email">Email</SelectItem>
                      <SelectItem value="phone">Phone</SelectItem>
                      <SelectItem value="either">Either</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Legal Acceptance Checkbox */}
                <TermsAgreementCheckbox
                  checked={termsAccepted}
                  onCheckedChange={setTermsAccepted}
                  error={errors.terms}
                />

                <Button
                  type="submit"
                  size="lg"
                  className="w-full gap-2"
                  disabled={isSubmitting}
                  data-cta-id="cta_partner_submit"
                >
                  {isSubmitting ? "Submitting..." : "Submit Partnership Application"}
                  {!isSubmitting && <ArrowRight className="h-5 w-5" />}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </section>

      <Footer />
    </div>
  );
}
