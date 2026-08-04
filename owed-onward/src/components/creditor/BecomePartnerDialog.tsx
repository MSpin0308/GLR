import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { getAttributionData } from "@/lib/tracking";
import { supabase } from "@/integrations/supabase/client";
import { CheckCircle2 } from "lucide-react";
import { IndustrySpecificQuestions, getVolumeFollowUpLabel } from "@/components/partner/IndustrySpecificQuestions";

const referenceSchema = z.object({
  name: z.string().min(2, "Name required"),
  company: z.string().min(2, "Company required"),
  phone: z.string().min(10, "Phone required"),
  email: z.string().email("Valid email required"),
  relationship: z.string().min(2, "Relationship required"),
});

const partnerApplicationSchema = z.object({
  fullName: z.string().min(2, "Full name required"),
  email: z.string().email("Valid email required"),
  phone: z.string().min(10, "Phone required"),
  companyName: z.string().min(2, "Company name required"),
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
  references: z.array(referenceSchema).min(0).max(3).optional(),
  additionalDetails: z.string().trim().max(2000).optional(),
  preferredContactMethod: z.enum(["email", "phone", "either"]),
  consentVerification: z.boolean().refine(val => val === true, "You must consent to verification"),
});

type PartnerApplicationForm = z.infer<typeof partnerApplicationSchema>;

interface BecomePartnerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function BecomePartnerDialog({ open, onOpenChange }: BecomePartnerDialogProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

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
    consentVerification: false,
  });
  const [estimatedCaseCount, setEstimatedCaseCount] = useState<string>("");
  const [industryAnswers, setIndustryAnswers] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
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

      // Determine partner_type_interest based on hasOwnJudgments
      // "yes" = client (has judgments to submit)
      // "no" = referral (only referring others)
      // "both" = both (has judgments AND will refer others)
      const partnerTypeInterest = formData.hasOwnJudgments === 'yes' ? 'client' 
        : formData.hasOwnJudgments === 'no' ? 'referral' 
        : 'both';

      const { data: submission, error: insertError } = await supabase
        .from('partner_applications')
        .insert([{
          full_name: formData.fullName,
          email: formData.email,
          phone: formData.phone,
          state: formData.state,
          estimated_case_count: parseInt(estimatedCaseCount || '0'),
          total_judgment_value: formData.estimatedValue || '',
          client_type: formData.businessType,
          business_website: formData.businessWebsite || null,
          years_in_business: formData.yearsInBusiness || null,
          business_ein: formData.businessEIN || null,
          professional_license_number: formData.professionalLicenseNumber || null,
          professional_license_state: formData.professionalLicenseState || null,
          estimated_annual_volume: formData.estimatedVolume || null,
          business_references: formData.references && formData.references.length > 0 
            ? formData.references 
            : null,
          partner_type_interest: partnerTypeInterest,
          has_own_judgments: formData.hasOwnJudgments || null,
          additional_details: formData.additionalDetails || null,
          consent_given: formData.consentVerification || false,
          company_name: formData.companyName || null,
          preferred_contact_method: formData.preferredContactMethod || 'email',
          notes: null,
          status: 'pending',
          industry_specific_answers: Object.keys(industryAnswers).length > 0 ? industryAnswers : null,
          ...attribution,
          page_path: '/creditor/dashboard',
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

      setIsSubmitted(true);
      toast({
        title: "Application Submitted!",
        description: "We'll review your application and contact you within 1-2 business days.",
      });

      // Reset after delay
      setTimeout(() => {
        setIsSubmitted(false);
        setFormData({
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
          consentVerification: false,
        });
        setEstimatedCaseCount("");
        setIndustryAnswers({});
        onOpenChange(false);
      }, 3000);

    } catch (error: any) {
      console.error('Submission error:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to submit application. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSubmitted) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <CheckCircle2 className="h-16 w-16 text-primary mb-4" />
            <h3 className="text-2xl font-semibold mb-2">Application Submitted!</h3>
            <p className="text-muted-foreground">
              We'll review your application and contact you within 1-2 business days.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  const addReference = () => {
    if ((formData.references?.length || 0) < 3) {
      setFormData(prev => ({
        ...prev,
        references: [
          ...(prev.references || []),
          { name: "", company: "", phone: "", email: "", relationship: "" }
        ]
      }));
    }
  };

  const removeReference = (index: number) => {
    setFormData(prev => ({
      ...prev,
      references: prev.references?.filter((_, i) => i !== index) || []
    }));
  };

  const updateReference = (index: number, field: keyof z.infer<typeof referenceSchema>, value: string) => {
    setFormData(prev => ({
      ...prev,
      references: prev.references?.map((ref, i) => 
        i === index ? { ...ref, [field]: value } : ref
      ) || []
    }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Become a Partner</DialogTitle>
          <DialogDescription>
            Apply for our partner program to unlock enhanced commissions, referral income, and exclusive features. Complete all fields for faster approval.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Contact Information */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-foreground">Contact Information</h3>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name *</Label>
                <Input
                  id="fullName"
                  value={formData.fullName}
                  onChange={(e) => handleInputChange("fullName", e.target.value)}
                  placeholder="John Doe"
                />
                {errors.fullName && <p className="text-sm text-destructive">{errors.fullName}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange("email", e.target.value)}
                  placeholder="john@company.com"
                />
                {errors.email && <p className="text-sm text-destructive">{errors.email}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone *</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => handleInputChange("phone", e.target.value)}
                  placeholder="(555) 123-4567"
                />
                {errors.phone && <p className="text-sm text-destructive">{errors.phone}</p>}
              </div>

              <div className="space-y-2">
                <Label>Preferred Contact Method *</Label>
                <Select onValueChange={(value) => handleInputChange("preferredContactMethod", value)} value={formData.preferredContactMethod}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select method" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="email">Email</SelectItem>
                    <SelectItem value="phone">Phone</SelectItem>
                    <SelectItem value="either">Either</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Business Information */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-foreground">Business Information</h3>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="companyName">Company Name *</Label>
                <Input
                  id="companyName"
                  value={formData.companyName}
                  onChange={(e) => handleInputChange("companyName", e.target.value)}
                  placeholder="ABC Law Firm"
                />
                {errors.companyName && <p className="text-sm text-destructive">{errors.companyName}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="businessType">Business Type *</Label>
                <Select
                  onValueChange={(value) => {
                    if (debug) console.log('[BecomePartnerDialog] businessType:', value);
                    handleInputChange("businessType", value);
                    setIndustryAnswers({});
                  }}
                  value={formData.businessType || undefined}
                >
                  <SelectTrigger id="businessType">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="law_firm">Law Firm / Attorney</SelectItem>
                    <SelectItem value="landlord">Landlord / Property Owner</SelectItem>
                    <SelectItem value="property_management">Property Management</SelectItem>
                    <SelectItem value="medical">Medical Practice</SelectItem>
                    <SelectItem value="contractor">Contractor</SelectItem>
                    <SelectItem value="small_business">Small Business</SelectItem>
                    <SelectItem value="lender">Lender</SelectItem>
                    <SelectItem value="government">Government</SelectItem>
                    <SelectItem value="judgment_investor">Judgment Investor</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
                {errors.businessType && <p className="text-sm text-destructive">{errors.businessType}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="state">State *</Label>
                <Select onValueChange={(value) => handleInputChange("state", value)} value={formData.state || undefined}>
                  <SelectTrigger id="state">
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
                {errors.state && <p className="text-sm text-destructive">{errors.state}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="businessWebsite">Business Website</Label>
                <Input
                  id="businessWebsite"
                  value={formData.businessWebsite}
                  onChange={(e) => handleInputChange("businessWebsite", e.target.value)}
                  placeholder="https://example.com"
                />
                {errors.businessWebsite && <p className="text-sm text-destructive">{errors.businessWebsite}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="yearsInBusiness">Years in Business</Label>
                <Input
                  id="yearsInBusiness"
                  value={formData.yearsInBusiness}
                  onChange={(e) => handleInputChange("yearsInBusiness", e.target.value)}
                  placeholder="5"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="businessEIN">Business EIN</Label>
                <Input
                  id="businessEIN"
                  value={formData.businessEIN}
                  onChange={(e) => handleInputChange("businessEIN", e.target.value)}
                  placeholder="12-3456789"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="professionalLicenseNumber">Professional License Number</Label>
                <Input
                  id="professionalLicenseNumber"
                  value={formData.professionalLicenseNumber}
                  onChange={(e) => handleInputChange("professionalLicenseNumber", e.target.value)}
                  placeholder="License #"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="professionalLicenseState">License State</Label>
                <Input
                  id="professionalLicenseState"
                  value={formData.professionalLicenseState}
                  onChange={(e) => handleInputChange("professionalLicenseState", e.target.value)}
                  placeholder="MI"
                  maxLength={2}
                />
              </div>
            </div>
          </div>

          {/* Volume Information */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-foreground">Partnership Type & Volume</h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Do you have your own judgments to submit? *</Label>
                <Select
                  onValueChange={(value) => handleInputChange("hasOwnJudgments", value)}
                  value={formData.hasOwnJudgments || undefined}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select option" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="yes">Yes - I have my own judgments</SelectItem>
                    <SelectItem value="no">No - I only want to refer others</SelectItem>
                    <SelectItem value="both">Both - I have judgments AND want to refer</SelectItem>
                  </SelectContent>
                </Select>
                {errors.hasOwnJudgments && <p className="text-sm text-destructive">{errors.hasOwnJudgments}</p>}
                <p className="text-xs text-muted-foreground">
                  {formData.hasOwnJudgments === 'yes' && 'You\'ll sign a Master Agreement for your cases'}
                  {formData.hasOwnJudgments === 'no' && 'You\'ll sign a Referral Agreement to earn referral commissions'}
                  {formData.hasOwnJudgments === 'both' && 'You\'ll sign both Master Agreement and Referral Agreement'}
                </p>
              </div>

              <div className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="estimatedVolume">Estimated Volume *</Label>
                  <Select 
                    onValueChange={(value) => {
                      if (debug) console.log('[BecomePartnerDialog] estimatedVolume:', value);
                      handleInputChange("estimatedVolume", value);
                      setEstimatedCaseCount(""); // Reset count when category changes
                    }} 
                    value={formData.estimatedVolume || undefined}
                  >
                    <SelectTrigger id="estimatedVolume">
                      <SelectValue placeholder="Select volume" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="recurring_monthly">Recurring - Multiple Cases Per Month</SelectItem>
                      <SelectItem value="recurring_quarterly">Recurring - Multiple Cases Per Quarter</SelectItem>
                      <SelectItem value="high_volume_annual">High Volume - 50+ Cases Per Year</SelectItem>
                      <SelectItem value="ongoing_relationship">Ongoing Relationship - Continuous Flow</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.estimatedVolume && <p className="text-sm text-destructive">{errors.estimatedVolume}</p>}
                  {debug && (
                    <p className="text-xs text-muted-foreground">
                      Debug — businessType: {String(formData.businessType || '')} | estimatedVolume: {String(formData.estimatedVolume || '')}
                    </p>
                  )}
                </div>
                
                {/* Conditional follow-up for case count */}
                {formData.estimatedVolume && getVolumeFollowUpLabel(formData.estimatedVolume) && (
                  <div className="space-y-2">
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

              <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="estimatedAnnualVolume">Estimated Annual Volume (Optional)</Label>
                <Input
                  id="estimatedAnnualVolume"
                  value={formData.estimatedAnnualVolume}
                  onChange={(e) => handleInputChange("estimatedAnnualVolume", e.target.value)}
                  placeholder="100-500 cases/year"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="estimatedValue">Average Case Value</Label>
                <Input
                  id="estimatedValue"
                  value={formData.estimatedValue}
                  onChange={(e) => handleInputChange("estimatedValue", e.target.value)}
                  placeholder="$5,000"
                />
              </div>
            </div>

            {/* Industry-Specific Questions */}
            {formData.businessType && (
              <IndustrySpecificQuestions
                businessType={formData.businessType}
                answers={industryAnswers}
                onChange={setIndustryAnswers}
              />
            )}
          </div>
          </div>

          {/* Business References */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">Business References (Optional)</h3>
              {(formData.references?.length || 0) < 3 && (
                <Button type="button" variant="outline" size="sm" onClick={addReference}>
                  Add Reference
                </Button>
              )}
            </div>
            {formData.references?.map((ref, index) => (
              <div key={index} className="p-4 border rounded-lg space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium">Reference {index + 1}</Label>
                  <Button type="button" variant="ghost" size="sm" onClick={() => removeReference(index)}>
                    Remove
                  </Button>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <Input
                    placeholder="Name"
                    value={ref.name}
                    onChange={(e) => updateReference(index, "name", e.target.value)}
                  />
                  <Input
                    placeholder="Company"
                    value={ref.company}
                    onChange={(e) => updateReference(index, "company", e.target.value)}
                  />
                  <Input
                    placeholder="Phone"
                    value={ref.phone}
                    onChange={(e) => updateReference(index, "phone", e.target.value)}
                  />
                  <Input
                    placeholder="Email"
                    type="email"
                    value={ref.email}
                    onChange={(e) => updateReference(index, "email", e.target.value)}
                  />
                  <Input
                    placeholder="Relationship"
                    value={ref.relationship}
                    onChange={(e) => updateReference(index, "relationship", e.target.value)}
                    className="md:col-span-2"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Additional Details */}
          <div className="space-y-2">
            <Label htmlFor="additionalDetails">Additional Details</Label>
            <Textarea
              id="additionalDetails"
              value={formData.additionalDetails}
              onChange={(e) => handleInputChange("additionalDetails", e.target.value)}
              placeholder="Tell us more about your business and partnership goals..."
              rows={4}
            />
          </div>

          {/* Consent */}
          <div className="space-y-2">
            <div className="flex items-start space-x-2">
              <Checkbox
                id="consentVerification"
                checked={formData.consentVerification}
                onCheckedChange={(checked) => 
                  setFormData(prev => ({ ...prev, consentVerification: checked === true }))
                }
              />
              <Label htmlFor="consentVerification" className="text-sm font-normal leading-tight cursor-pointer">
                I consent to verification of the information provided, including business references and professional credentials. *
              </Label>
            </div>
            {errors.consentVerification && <p className="text-sm text-destructive">{errors.consentVerification}</p>}
          </div>

          <div className="flex gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="flex-1"
            >
              {isSubmitting ? "Submitting..." : "Submit Application"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
