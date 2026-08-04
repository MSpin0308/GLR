import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ArrowRight, Upload, CheckCircle2, FileText, Shield, Search, Scale, Globe, DollarSign, CalendarIcon, HelpCircle, Building2 } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import Footer from "@/components/Footer";
import { useTracking } from "@/hooks/useTracking";
import { getAttributionData, trackFormView } from "@/lib/tracking";
import { supabase } from "@/integrations/supabase/client";
import { Navigation } from "@/components/Navigation";
import { SubmissionTypeNav } from "@/components/intake/SubmissionTypeNav";
import UrgencyBadge from "@/components/UrgencyBadge";
import { ScreeningQuestions } from "@/components/intake/ScreeningQuestions";
import { ClientTypeQuestions } from "@/components/intake/ClientTypeQuestions";
import { TermsAgreementCheckbox } from "@/components/intake/TermsAgreementCheckbox";

const caseSubmissionSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(100, "Name must be less than 100 characters"),
  email: z.string().trim().email("Please enter a valid email address").max(255, "Email must be less than 255 characters"),
  phone: z.string().trim().min(10, "Please enter a valid phone number").max(20, "Phone number is too long"),
  state: z.enum(["MI", "IN", "IL", "WI", "MN"], { required_error: "Please select a state" }),
  county: z.string().trim().min(1, "County is required for verification").max(100, "County must be less than 100 characters"),
  courtCaseNumber: z.string().trim().min(1, "Court case number is required").max(50, "Case number must be less than 50 characters"),
  judgmentAmount: z.string().min(1, "Judgment amount is required"),
  judgmentDate: z.date({ required_error: "Date of judgment is required" }),
  debtorName: z.string().trim().min(1, "Debtor name is required").max(100, "Debtor name must be less than 100 characters"),
  caseDetails: z.string().trim().max(2000, "Case details must be less than 2000 characters").optional(),
  wantsCallback: z.boolean().optional(),
  referralSource: z.string().optional(),
  file: z.instanceof(File).optional(),
});

type CaseSubmissionForm = z.infer<typeof caseSubmissionSchema>;

const SubmitYourCase = () => {
  const { toast } = useToast();
  const { trackCTA } = useTracking('single_case', '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  // Track form view on mount and load quiz data
  useEffect(() => {
    trackFormView();
    
    // Capture referral code from URL
    const params = new URLSearchParams(window.location.search);
    const refCode = params.get('ref');
    if (refCode) {
      sessionStorage.setItem('referral_code', refCode);
      console.log('Referral code captured:', refCode);
    }
    
    // Load quiz results from sessionStorage if available
    const quizResults = sessionStorage.getItem('quizResults');
    if (quizResults) {
      try {
        const parsed = JSON.parse(quizResults);
        setFormData(prev => ({
          ...prev,
          caseDetails: prev.caseDetails 
            ? `${prev.caseDetails}\n\nQualifier Quiz Results:\nScore: ${parsed.score}/100\nRecovery Likelihood: ${parsed.recoveryLikelihood || 'Unknown'}`
            : `Qualifier Quiz Results:\nScore: ${parsed.score}/100\nRecovery Likelihood: ${parsed.recoveryLikelihood || 'Unknown'}`
        }));
      } catch (e) {
        console.error('Error parsing quiz results:', e);
      }
    }
  }, []);
  
  const [formData, setFormData] = useState<Partial<CaseSubmissionForm>>({
    fullName: "",
    email: "",
    phone: "",
    state: undefined,
    county: "",
    courtCaseNumber: "",
    judgmentAmount: "",
    debtorName: "",
    caseDetails: "",
    wantsCallback: false,
    referralSource: "",
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [judgmentDate, setJudgmentDate] = useState<Date | undefined>();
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

  const handleInputChange = (field: keyof CaseSubmissionForm, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please upload a file smaller than 10MB",
          variant: "destructive",
        });
        return;
      }
      setSelectedFile(file);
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
      // Validate form data
      const validationData = {
        ...formData,
        state: formData.state as "MI" | "IN" | "IL" | "WI" | "MN" | undefined,
        judgmentDate,
        file: selectedFile || undefined,
      };

      const result = caseSubmissionSchema.safeParse(validationData);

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
          description: "Please check the form for errors and try again",
          variant: "destructive",
        });
        setIsSubmitting(false);
        return;
      }

      // Get attribution data
      const attribution = getAttributionData('single_case', '');
      
      // Prepare lead data with screening answers and client type
      const leadData = {
        full_name: formData.fullName || '',
        email: formData.email || '',
        phone: formData.phone || '',
        state: formData.state || '',
        county: formData.county || null,
        court_case_number: formData.courtCaseNumber || null,
        judgment_amount: formData.judgmentAmount || null,
        judgment_date: judgmentDate?.toISOString(),
        debtor_name: formData.debtorName,
        case_details: formData.caseDetails,
        knows_debtor_address: screeningAnswers.knowsDebtorAddress || null,
        knows_debtor_employer: screeningAnswers.knowsDebtorEmployer || null,
        debtor_bankruptcy_status: screeningAnswers.debtorBankruptcyStatus || null,
        previous_collection_attempts: screeningAnswers.previousCollectionAttempts,
        wants_callback: formData.wantsCallback || false,
        referral_source: formData.referralSource || null,
        client_type: clientTypeAnswers.business_type || clientTypeAnswers.submitter_type || null,
        industry_specific_answers: clientTypeAnswers,
        ...attribution,
      };

      // Submit to database
      const { error } = await (supabase as any)
        .from('leads')
        .insert([leadData]);
      
      if (error) {
        console.error('Submission error:', error);
        throw error;
      }

      // Success state
      setIsSubmitted(true);
      toast({
        title: "Case Submitted Successfully",
        description: "We'll review your judgment within one business day. Sign up for instant access to your case portal!",
      });

      // Track referral if present
      const referralCode = sessionStorage.getItem('referral_code');
      if (referralCode) {
        try {
          await supabase.functions.invoke('track-referral', {
            body: {
              referral_code: referralCode,
              case_id: null, // For leads, we don't have case_id yet
              organization_id: null, // Lead not converted yet
            }
          });
          sessionStorage.removeItem('referral_code');
          console.log('Referral tracked successfully:', referralCode);
        } catch (refError) {
          console.error('Error tracking referral:', refError);
          // Don't fail the submission if referral tracking fails
        }
      }

      // Fire success event
      if (typeof window !== 'undefined' && (window as any).gtag) {
        (window as any).gtag('event', 'form_success', {
          form_name: 'submit_case',
          page_path: window.location.pathname,
        });
      }

      // Scroll to confirmation
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      console.error("Submission error:", error);
      toast({
        title: "Submission Failed",
        description: "Something went wrong. Please try again or contact us directly.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const trustIndicators = [
    { icon: CheckCircle2, text: "No Upfront Fees — Ever" },
    { icon: Search, text: "Professional Asset Discovery" },
    { icon: Scale, text: "Court-Approved Enforcement" },
    { icon: Globe, text: "Serving Five Midwest States" },
    { icon: DollarSign, text: "Over $2.8 Million Recovered" },
  ];

  if (isSubmitted) {
    return (
      <>
        <Navigation />
        <div className="min-h-screen bg-background">

        {/* Success Confirmation */}

        {/* Success Confirmation */}
        <section className="py-16 md:py-24">
          <div className="container mx-auto px-4 max-w-3xl text-center">
            <div className="mb-8 flex justify-center">
              <div className="rounded-full bg-primary/10 p-6">
                <CheckCircle2 className="h-16 w-16 text-primary" />
              </div>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-6">
              Thank You — Your Case Has Been Received.
            </h1>
            <p className="text-lg text-muted-foreground mb-8">
              We'll review your judgment within one business day.
            </p>
            
            {/* Sign Up CTA */}
            <div className="mb-10 p-6 bg-gradient-to-br from-primary/10 to-accent/10 rounded-2xl border border-primary/20">
              <h2 className="text-2xl font-bold mb-3">Create Your Account for Instant Access</h2>
              <p className="text-muted-foreground mb-4">
                Sign up now to access your secure client portal, track case progress in real-time, and manage documents.
              </p>
              <Button size="lg" asChild className="bg-gradient-to-r from-primary to-primary-light">
                <Link to="/auth" data-cta-id="cta_success_signup">
                  Sign Up Now - It's Free <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
            </div>

            <Card className="mb-8 text-left">
              <CardContent className="pt-6">
                <h3 className="font-semibold text-foreground mb-4">What Happens Next:</h3>
                <ul className="space-y-3 text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                    <span>Confirmation email with reference number</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                    <span>Expected review timeline</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                    <span>Next steps if your judgment is enforceable</span>
                  </li>
                </ul>
                <p className="mt-6 text-foreground font-medium">
                  A recovery specialist will reach out directly by phone or email.
                </p>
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
      </>
    );
  }

  return (
    <>
      <Navigation />
      <div className="min-h-screen bg-background">

      {/* Hero */}
      <section className="bg-gradient-to-b from-primary/10 to-background py-16 md:py-24">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
            Start Your Recovery — Free Case Evaluation.
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto mb-8">
            You've already won in court. Now let us collect what you're owed.
            <br />
            Our process is 100% risk-free: no upfront costs, no hidden fees.
          </p>
          <Button
            size="lg"
            className="gap-2"
            data-cta-id="cta_hero_submit_case"
            onClick={() => {
              trackCTA('cta_hero_submit_case');
              document.getElementById("case-form")?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            Submit My Judgment Now
            <ArrowRight className="h-5 w-5" />
          </Button>
          
          {/* Urgency Badges */}
          <div className="flex flex-wrap gap-3 justify-center mt-8">
            <UrgencyBadge type="review-time" />
            <UrgencyBadge type="acceptance" />
          </div>

        </div>
      </section>

      {/* Intro / Reassurance */}
      <section className="py-16 bg-card">
        <div className="container mx-auto px-4 max-w-4xl">
          <h2 className="text-3xl font-bold text-foreground text-center mb-8">
            Before You Submit, Here's What Happens Next:
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <div className="rounded-full bg-primary/10 p-3 shrink-0">
                    <FileText className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground mb-2">1. Review</h3>
                    <p className="text-muted-foreground">We review your judgment for enforceability and age.</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <div className="rounded-full bg-primary/10 p-3 shrink-0">
                    <Search className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground mb-2">2. Locate</h3>
                    <p className="text-muted-foreground">We locate the debtor using legal skip-tracing tools.</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <div className="rounded-full bg-primary/10 p-3 shrink-0">
                    <Scale className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground mb-2">3. Enforce</h3>
                    <p className="text-muted-foreground">We begin enforcement — wage garnishments, levies, liens, or negotiated payments.</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <div className="rounded-full bg-primary/10 p-3 shrink-0">
                    <DollarSign className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground mb-2">4. Get Paid</h3>
                    <p className="text-muted-foreground">You get paid. We only earn a fee once funds are recovered.</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Alert className="mt-8">
            <AlertDescription className="text-center text-foreground">
              <strong>Average initial payments begin within 60–120 days</strong> after enforcement starts.
            </AlertDescription>
          </Alert>
        </div>
      </section>

      {/* Form Section */}
      <section id="case-form" className="py-16 md:py-24">
        <div className="container mx-auto px-4 max-w-3xl">
          {/* Choose The Right Form - moved here */}
          <div className="mb-8">
            <SubmissionTypeNav />
          </div>

          {/* Sign Up CTA */}
          <div className="mb-10 p-6 bg-gradient-to-br from-primary/10 to-accent/10 rounded-2xl border border-primary/20 text-center">
            <h3 className="text-xl font-bold mb-2">Already Ready to Get Started?</h3>
            <p className="text-muted-foreground mb-4">
              Skip the review process and create your account now for instant access to our secure client portal.
            </p>
            <Button size="lg" variant="default" asChild>
              <Link to="/auth" data-cta-id="cta_form_direct_signup">
                Sign Up Now - It's Free <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
            <p className="text-xs text-muted-foreground mt-3">
              You can submit your case after creating an account
            </p>
          </div>

          <div className="text-center mb-8">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Submit Your Judgment for Review
            </h2>
            <p className="text-lg text-muted-foreground">
              Complete the form below — it takes about two minutes. A recovery specialist will contact you within one business day.
            </p>
          </div>

          <Card>
            <CardContent className="pt-6">
              <form onSubmit={handleSubmit} className="space-y-6" data-lead-form="true">
                {/* Full Name */}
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

                {/* Email */}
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

                {/* Phone */}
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

                {/* State */}
                <div>
                  <Label htmlFor="state">
                    State of Judgment <span className="text-destructive">*</span>
                  </Label>
                  <Select value={formData.state} onValueChange={(value) => handleInputChange("state", value)}>
                    <SelectTrigger className={errors.state ? "border-destructive" : ""}>
                      <SelectValue placeholder="Select a state" />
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

                {/* County */}
                <div>
                  <Label htmlFor="county">County (where judgment was entered) <span className="text-destructive">*</span></Label>
                  <Input
                    id="county"
                    value={formData.county || ""}
                    onChange={(e) => handleInputChange("county", e.target.value)}
                    placeholder="e.g., Wayne, Cook, Dane"
                  />
                  <p className="text-sm text-muted-foreground mt-1">This helps us identify the correct court.</p>
                </div>

                {/* Court Case Number */}
                <div>
                  <Label htmlFor="courtCaseNumber">Court Case Number <span className="text-destructive">*</span></Label>
                  <Input
                    id="courtCaseNumber"
                    value={formData.courtCaseNumber || ""}
                    onChange={(e) => handleInputChange("courtCaseNumber", e.target.value)}
                    placeholder="e.g., 2024-SC-12345"
                  />
                  <p className="text-sm text-muted-foreground mt-1">Found on your judgment paperwork. Required unless you upload the judgment document below.</p>
                </div>

                {/* Judgment Amount */}
                <div>
                  <Label htmlFor="judgmentAmount">Judgment Amount <span className="text-destructive">*</span></Label>
                  <Input
                    id="judgmentAmount"
                    type="text"
                    value={formData.judgmentAmount}
                    onChange={(e) => handleInputChange("judgmentAmount", e.target.value)}
                    placeholder="$5,000"
                  />
                  <p className="text-sm text-muted-foreground mt-1">Estimate if unsure; we'll verify from your court paperwork.</p>
                </div>

                {/* Judgment Date */}
                <div>
                  <Label>Date of Judgment <span className="text-destructive">*</span></Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !judgmentDate && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {judgmentDate ? format(judgmentDate, "PPP") : <span>Pick a date</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={judgmentDate}
                        onSelect={setJudgmentDate}
                        disabled={(date) => date > new Date() || date < new Date("1900-01-01")}
                        initialFocus
                        className="pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                {/* Debtor Name */}
                <div>
                  <Label htmlFor="debtorName">Debtor's Name <span className="text-destructive">*</span></Label>
                  <Input
                    id="debtorName"
                    value={formData.debtorName}
                    onChange={(e) => handleInputChange("debtorName", e.target.value)}
                    placeholder="Jane Smith"
                  />
                </div>

                {/* Client Type Questions */}
                <div className="border-t pt-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Building2 className="h-5 w-5 text-primary" />
                    <h3 className="font-semibold text-foreground">About You</h3>
                  </div>
                  <ClientTypeQuestions
                    answers={clientTypeAnswers}
                    onChange={setClientTypeAnswers}
                  />
                </div>

                {/* Screening Questions */}
                <div className="border-t pt-6">
                  <div className="flex items-center gap-2 mb-4">
                    <HelpCircle className="h-5 w-5 text-primary" />
                    <h3 className="font-semibold text-foreground">Quick Questions (Helps us evaluate your case faster)</h3>
                  </div>
                  <ScreeningQuestions
                    values={screeningAnswers}
                    onChange={setScreeningAnswers}
                  />
                </div>

                {/* Case Details */}
                <div>
                  <Label htmlFor="caseDetails">Case Details / Notes</Label>
                  <Textarea
                    id="caseDetails"
                    value={formData.caseDetails}
                    onChange={(e) => handleInputChange("caseDetails", e.target.value)}
                    placeholder="Provide any additional context about your case..."
                    rows={5}
                    className={errors.caseDetails ? "border-destructive" : ""}
                  />
                  {errors.caseDetails && <p className="text-sm text-destructive mt-1">{errors.caseDetails}</p>}
                </div>

                {/* Callback + Referral Source */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-start space-x-3 p-3 rounded-lg border bg-muted/30">
                    <input
                      type="checkbox"
                      id="wantsCallback"
                      checked={formData.wantsCallback || false}
                      onChange={(e) => handleInputChange("wantsCallback", e.target.checked)}
                      className="mt-1 h-4 w-4 rounded border-gray-300"
                    />
                    <div>
                      <Label htmlFor="wantsCallback" className="cursor-pointer font-medium">I'd like a personal consultation</Label>
                      <p className="text-xs text-muted-foreground mt-0.5">We'll call you to discuss your case in detail</p>
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="referralSource">How did you hear about us?</Label>
                    <select
                      id="referralSource"
                      value={formData.referralSource || ""}
                      onChange={(e) => handleInputChange("referralSource", e.target.value)}
                      className="w-full mt-1 px-3 py-2 border rounded-md text-sm"
                    >
                      <option value="">Select...</option>
                      <option value="google">Google Search</option>
                      <option value="social_media">Social Media</option>
                      <option value="attorney_referral">Attorney Referral</option>
                      <option value="friend_family">Friend or Family</option>
                      <option value="property_manager">Property Manager</option>
                      <option value="other_business">Another Business</option>
                      <option value="court_website">Court Website</option>
                      <option value="other">Other</option>
                    </select>
                    {formData.referralSource === "other" && (
                      <Input
                        value={formData.referralSourceOther || ""}
                        onChange={(e) => handleInputChange("referralSourceOther", e.target.value)}
                        placeholder="Please specify..."
                        className="mt-1"
                      />
                    )}
                  </div>
                </div>

                {/* File Upload */}
                <div>
                  <Label htmlFor="file">Upload Judgment Document {!formData.courtCaseNumber?.trim() && <span className="text-destructive">*</span>}</Label>
                  <div className="mt-2">
                    <label
                      htmlFor="file"
                      className="flex items-center justify-center w-full px-4 py-6 border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-primary transition-colors"
                    >
                      <div className="text-center">
                        <Upload className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
                        <p className="text-sm text-muted-foreground">
                          {selectedFile ? selectedFile.name : "Click to upload PDF or image (max 10MB)"}
                        </p>
                      </div>
                      <input
                        id="file"
                        type="file"
                        className="hidden"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={handleFileChange}
                      />
                    </label>
                  </div>
                </div>

                {/* Legal Acceptance Checkbox */}
                <TermsAgreementCheckbox
                  checked={termsAccepted}
                  onCheckedChange={setTermsAccepted}
                  error={errors.terms}
                />

                {/* Submit Button */}
                <Button type="submit" size="lg" className="w-full gap-2" disabled={isSubmitting}>
                  {isSubmitting ? "Submitting..." : "Request Free Evaluation"}
                  {!isSubmitting && <ArrowRight className="h-5 w-5" />}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Trust Indicators */}
      <section className="py-16 bg-card">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-6 max-w-5xl mx-auto">
            {trustIndicators.map((item, index) => (
              <div key={index} className="text-center">
                <div className="flex justify-center mb-3">
                  <div className="rounded-full bg-primary/10 p-4">
                    <item.icon className="h-6 w-6 text-primary" />
                  </div>
                </div>
                <p className="text-sm font-medium text-foreground">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Secondary CTA */}
      <section className="py-16 bg-gradient-to-b from-background to-primary/5">
        <div className="container mx-auto px-4 text-center max-w-3xl">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Have Multiple Judgments to Submit?
          </h2>
          <p className="text-lg text-muted-foreground mb-8">
            We offer streamlined processing and specialized pricing for bulk submissions.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/bulk-case-submission">
              <Button size="lg" variant="outline" className="gap-2" data-cta-id="submit_form_bottom_bulk">
                Submit Multiple Judgments
                <ArrowRight className="h-5 w-5" />
              </Button>
            </Link>
            <Link to="/become-a-partner">
              <Button size="lg" variant="secondary" className="gap-2" data-cta-id="submit_form_bottom_partner">
                Partner With Us
                <ArrowRight className="h-5 w-5" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
    </>
  );
};

export default SubmitYourCase;
