import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { Info, CheckCircle2 } from "lucide-react";
interface IndustrySpecificQuestionsProps {
  businessType: string;
  answers: Record<string, string>;
  onChange: (answers: Record<string, string>) => void;
}

export function IndustrySpecificQuestions({ businessType, answers, onChange }: IndustrySpecificQuestionsProps) {
  const handleChange = (field: string, value: string) => {
    onChange({ ...answers, [field]: value });
  };

  // List of business types that have specific questions
  const typesWithQuestions = ['landlord', 'property_management', 'judgment_investor', 'law_firm', 'medical', 'contractor', 'lender', 'small_business', 'government', 'other'];
  
  // Don't render anything if no business type or if the type doesn't have specific questions
  if (!businessType || !typesWithQuestions.includes(businessType)) return null;

  return (
    <div className="space-y-4 p-4 bg-muted/50 rounded-lg border">
      <h4 className="font-semibold text-sm">Additional Information for Your Industry</h4>
      
      {/* Landlord / Property Owner - REDESIGNED */}
      {businessType === 'landlord' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>What best describes your role?</Label>
            <Select value={answers.landlord_role || ''} onValueChange={(v) => handleChange('landlord_role', v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select your role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="self_manage">Landlord - I self-manage my properties</SelectItem>
                <SelectItem value="uses_pm">Landlord - I use a property management company</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* If uses PM company */}
          {answers.landlord_role === 'uses_pm' && (
            <>
              <div className="space-y-2">
                <Label>Name of your property management company</Label>
                <Input 
                  value={answers.pm_company_name || ''} 
                  onChange={(e) => handleChange('pm_company_name', e.target.value)}
                  placeholder="Enter property management company name"
                />
              </div>
              <div className="space-y-2">
                <Label>How many rental units do you own?</Label>
                <Select value={answers.rental_units || ''} onValueChange={(v) => handleChange('rental_units', v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select range" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1-5">1-5 units</SelectItem>
                    <SelectItem value="6-20">6-20 units</SelectItem>
                    <SelectItem value="21-50">21-50 units</SelectItem>
                    <SelectItem value="51-100">51-100 units</SelectItem>
                    <SelectItem value="100+">100+ units</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Who files the eviction judgments?</Label>
                <RadioGroup value={answers.who_files_judgments || ''} onValueChange={(v) => handleChange('who_files_judgments', v)}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="i_do" id="files-me" />
                    <Label htmlFor="files-me" className="font-normal">I do (the property owner)</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="pm_does" id="files-pm" />
                    <Label htmlFor="files-pm" className="font-normal">My property management company does</Label>
                  </div>
                </RadioGroup>
              </div>
            </>
          )}

          {/* If self-manages */}
          {answers.landlord_role === 'self_manage' && (
            <>
              <div className="space-y-2">
                <Label>How many rental units do you own/manage?</Label>
                <Select value={answers.rental_units || ''} onValueChange={(v) => handleChange('rental_units', v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select range" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1-5">1-5 units</SelectItem>
                    <SelectItem value="6-20">6-20 units</SelectItem>
                    <SelectItem value="21-50">21-50 units</SelectItem>
                    <SelectItem value="51-100">51-100 units</SelectItem>
                    <SelectItem value="100+">100+ units</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Confirm: You file the eviction judgments yourself?</Label>
                <RadioGroup value={answers.files_own_judgments || ''} onValueChange={(v) => handleChange('files_own_judgments', v)}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="yes" id="self-files-yes" />
                    <Label htmlFor="self-files-yes" className="font-normal">Yes</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="no" id="self-files-no" />
                    <Label htmlFor="self-files-no" className="font-normal">No</Label>
                  </div>
                </RadioGroup>
              </div>
            </>
          )}
        </div>
      )}

      {/* Property Management - REDESIGNED WITH ROUTING */}
      {businessType === 'property_management' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>How many landlord clients do you represent?</Label>
            <Select value={answers.landlord_clients || ''} onValueChange={(v) => handleChange('landlord_clients', v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1-10">1-10 clients</SelectItem>
                <SelectItem value="11-25">11-25 clients</SelectItem>
                <SelectItem value="26-50">26-50 clients</SelectItem>
                <SelectItem value="51-100">51-100 clients</SelectItem>
                <SelectItem value="100+">100+ clients</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Approximate number of units under management?</Label>
            <Select value={answers.units_managed || ''} onValueChange={(v) => handleChange('units_managed', v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1-50">1-50 units</SelectItem>
                <SelectItem value="51-200">51-200 units</SelectItem>
                <SelectItem value="201-500">201-500 units</SelectItem>
                <SelectItem value="501-1000">501-1000 units</SelectItem>
                <SelectItem value="1000+">1000+ units</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Who typically files the eviction judgments?</Label>
            <RadioGroup value={answers.who_files_judgments || ''} onValueChange={(v) => handleChange('who_files_judgments', v)}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="we_do" id="pm-files-we" />
                <Label htmlFor="pm-files-we" className="font-normal">We do (the property management company)</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="owner_does" id="pm-files-owner" />
                <Label htmlFor="pm-files-owner" className="font-normal">The property owner does</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="varies" id="pm-files-varies" />
                <Label htmlFor="pm-files-varies" className="font-normal">Varies by client</Label>
              </div>
            </RadioGroup>
          </div>

          {/* PM is the Judgment Holder - Direct Client Confirmation */}
          {answers.who_files_judgments === 'we_do' && (
            <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-medium text-foreground">Great! You can work directly with us as a client partner.</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    As the legal judgment holder, you can submit cases directly through our platform and manage the collection process for your landlord clients.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* PM is NOT the Judgment Holder - Show Partnership Options */}
          {(answers.who_files_judgments === 'owner_does' || answers.who_files_judgments === 'varies') && (
            <>
              <div className="p-4 bg-muted/50 border border-border rounded-lg">
                <div className="flex items-start gap-3">
                  <Info className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-foreground">Partnership Options Available</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Since your landlord clients are the legal judgment holders, we have partnership options that can still earn you commissions on their recovered judgments.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label>How would you like to work with us?</Label>
                <RadioGroup value={answers.pm_partnership_type || ''} onValueChange={(v) => handleChange('pm_partnership_type', v)}>
                  <div className="flex items-start space-x-2 p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors">
                    <RadioGroupItem value="referral" id="pm-partner-referral" className="mt-1" />
                    <div>
                      <Label htmlFor="pm-partner-referral" className="font-medium cursor-pointer">Referral Partner</Label>
                      <p className="text-sm text-muted-foreground">Share a referral link with your landlord clients. They sign up themselves and you earn commission on successful collections.</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-2 p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors">
                    <RadioGroupItem value="facilitated" id="pm-partner-facilitated" className="mt-1" />
                    <div>
                      <Label htmlFor="pm-partner-facilitated" className="font-medium cursor-pointer">Facilitated Submission</Label>
                      <p className="text-sm text-muted-foreground">You submit case information on behalf of your landlord clients. Property owners will sign the legal documents, and you can earn referral commission.</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-2 p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors">
                    <RadioGroupItem value="both" id="pm-partner-both" className="mt-1" />
                    <div>
                      <Label htmlFor="pm-partner-both" className="font-medium cursor-pointer">Both Options</Label>
                      <p className="text-sm text-muted-foreground">Offer both referral and facilitated submission depending on each client's preference.</p>
                    </div>
                  </div>
                </RadioGroup>
              </div>

              {/* Facilitated Submission Questions */}
              {(answers.pm_partnership_type === 'facilitated' || answers.pm_partnership_type === 'both') && (
                <>
                  <div className="p-4 bg-muted/50 border border-border rounded-lg space-y-3">
                    <div className="flex items-start gap-2">
                      <Info className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="font-medium text-sm">How Facilitated Submission Works</p>
                        <ol className="text-sm text-muted-foreground mt-2 space-y-1 list-decimal list-inside">
                          <li>You submit case information through our portal</li>
                          <li>We contact the property owner to sign the required legal documents</li>
                          <li>Once signed, we proceed with collection</li>
                          <li>You receive referral commission on successful collections (if opted in)</li>
                        </ol>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Can you provide property owner contact information for each case?</Label>
                    <RadioGroup value={answers.can_provide_owner_info || ''} onValueChange={(v) => handleChange('can_provide_owner_info', v)}>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="yes_all" id="owner-info-all" />
                        <Label htmlFor="owner-info-all" className="font-normal">Yes, I have all owner contact details</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="yes_most" id="owner-info-most" />
                        <Label htmlFor="owner-info-most" className="font-normal">Yes, for most owners</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="may_need_gather" id="owner-info-gather" />
                        <Label htmlFor="owner-info-gather" className="font-normal">I may need to gather some information</Label>
                      </div>
                    </RadioGroup>
                  </div>

                  <div className="space-y-2">
                    <Label>Are your landlord clients willing to sign legal documents (acknowledgment of assignment)?</Label>
                    <RadioGroup value={answers.owners_will_sign || ''} onValueChange={(v) => handleChange('owners_will_sign', v)}>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="yes" id="owners-sign-yes" />
                        <Label htmlFor="owners-sign-yes" className="font-normal">Yes, they understand and will sign</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="discuss_first" id="owners-sign-discuss" />
                        <Label htmlFor="owners-sign-discuss" className="font-normal">I'll need to discuss with them first</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="not_sure" id="owners-sign-unsure" />
                        <Label htmlFor="owners-sign-unsure" className="font-normal">Not sure</Label>
                      </div>
                    </RadioGroup>
                  </div>

                  <div className="space-y-2">
                    <Label>Would you like to earn a referral commission on cases you facilitate?</Label>
                    <RadioGroup value={answers.wants_referral_commission || ''} onValueChange={(v) => handleChange('wants_referral_commission', v)}>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="yes" id="commission-yes" />
                        <Label htmlFor="commission-yes" className="font-normal">Yes, I'd like to earn commission on facilitated cases</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="no" id="commission-no" />
                        <Label htmlFor="commission-no" className="font-normal">No, this is just a service for my clients</Label>
                      </div>
                    </RadioGroup>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      )}

      {/* Judgment Investor - REFRAMED */}
      {businessType === 'judgment_investor' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>What is your approximate portfolio size? (Number of judgments)</Label>
            <Select value={answers.portfolio_size || ''} onValueChange={(v) => handleChange('portfolio_size', v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1-10">1-10 judgments</SelectItem>
                <SelectItem value="11-50">11-50 judgments</SelectItem>
                <SelectItem value="51-100">51-100 judgments</SelectItem>
                <SelectItem value="101-500">101-500 judgments</SelectItem>
                <SelectItem value="500+">500+ judgments</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Average judgment value in your portfolio?</Label>
            <Select value={answers.avg_judgment_value || ''} onValueChange={(v) => handleChange('avg_judgment_value', v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="under_5k">Under $5,000</SelectItem>
                <SelectItem value="5k-15k">$5,000 - $15,000</SelectItem>
                <SelectItem value="15k-50k">$15,000 - $50,000</SelectItem>
                <SelectItem value="50k-100k">$50,000 - $100,000</SelectItem>
                <SelectItem value="over_100k">$100,000+</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>What types of judgments do you currently hold?</Label>
            <Select value={answers.judgment_types || ''} onValueChange={(v) => handleChange('judgment_types', v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="consumer">Consumer judgments only</SelectItem>
                <SelectItem value="commercial">Commercial judgments only</SelectItem>
                <SelectItem value="both">Both consumer and commercial</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>How did you acquire these judgments?</Label>
            <Select value={answers.acquisition_method || ''} onValueChange={(v) => handleChange('acquisition_method', v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select method" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="purchased_creditors">Purchased from original creditors</SelectItem>
                <SelectItem value="purchased_investors">Purchased from other investors</SelectItem>
                <SelectItem value="assigned_business">Assigned from related business</SelectItem>
                <SelectItem value="mixed">Mixed sources</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Are you the current legal judgment holder of record?</Label>
            <RadioGroup value={answers.is_legal_holder || ''} onValueChange={(v) => handleChange('is_legal_holder', v)}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="yes_all" id="holder-all" />
                <Label htmlFor="holder-all" className="font-normal">Yes, for all judgments</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="yes_most" id="holder-most" />
                <Label htmlFor="holder-most" className="font-normal">Yes, for most judgments</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="pending" id="holder-pending" />
                <Label htmlFor="holder-pending" className="font-normal">Assignments pending on some</Label>
              </div>
            </RadioGroup>
          </div>
        </div>
      )}

      {/* Law Firm */}
      {businessType === 'law_firm' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>What practice areas does your firm focus on?</Label>
            <Input 
              value={answers.practice_areas || ''} 
              onChange={(e) => handleChange('practice_areas', e.target.value)}
              placeholder="e.g., Collections, Real Estate, Commercial Litigation"
            />
          </div>
          <div className="space-y-2">
            <Label>How many attorneys in your firm?</Label>
            <Select value={answers.attorney_count || ''} onValueChange={(v) => handleChange('attorney_count', v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="solo">Solo practitioner</SelectItem>
                <SelectItem value="2-5">2-5 attorneys</SelectItem>
                <SelectItem value="6-15">6-15 attorneys</SelectItem>
                <SelectItem value="16-50">16-50 attorneys</SelectItem>
                <SelectItem value="50+">50+ attorneys</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Do you handle judgment collection in-house or refer out?</Label>
            <RadioGroup value={answers.collection_handling || ''} onValueChange={(v) => handleChange('collection_handling', v)}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="in_house" id="col-inhouse" />
                <Label htmlFor="col-inhouse" className="font-normal">In-house</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="refer_out" id="col-refer" />
                <Label htmlFor="col-refer" className="font-normal">Refer out</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="both" id="col-both" />
                <Label htmlFor="col-both" className="font-normal">Both</Label>
              </div>
            </RadioGroup>
          </div>
        </div>
      )}

      {/* Medical / Healthcare - ENHANCED */}
      {businessType === 'medical' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Type of practice?</Label>
            <Select value={answers.practice_type || ''} onValueChange={(v) => handleChange('practice_type', v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="hospital">Hospital</SelectItem>
                <SelectItem value="clinic">Clinic / Urgent Care</SelectItem>
                <SelectItem value="dental">Dental Practice</SelectItem>
                <SelectItem value="specialist">Specialist Office</SelectItem>
                <SelectItem value="mental_health">Mental Health / Behavioral</SelectItem>
                <SelectItem value="other">Other Medical</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* If Other selected, show text input */}
          {answers.practice_type === 'other' && (
            <div className="space-y-2">
              <Label>Please specify type of practice</Label>
              <Input 
                value={answers.practice_type_other || ''} 
                onChange={(e) => handleChange('practice_type_other', e.target.value)}
                placeholder="Enter your practice type"
              />
            </div>
          )}

          <div className="space-y-2">
            <Label>Do you currently use a billing service?</Label>
            <RadioGroup value={answers.uses_billing_service || ''} onValueChange={(v) => handleChange('uses_billing_service', v)}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="yes" id="billing-yes" />
                <Label htmlFor="billing-yes" className="font-normal">Yes</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="no" id="billing-no" />
                <Label htmlFor="billing-no" className="font-normal">No, in-house billing</Label>
              </div>
            </RadioGroup>
          </div>

          {/* If uses billing service, ask for name */}
          {answers.uses_billing_service === 'yes' && (
            <div className="space-y-2">
              <Label>Name of billing company/service</Label>
              <Input 
                value={answers.billing_company_name || ''} 
                onChange={(e) => handleChange('billing_company_name', e.target.value)}
                placeholder="Enter billing company name"
              />
            </div>
          )}

          <div className="space-y-2">
            <Label>Has billing/collection activity been stopped for the accounts you are submitting?</Label>
            <RadioGroup value={answers.billing_stopped || ''} onValueChange={(v) => handleChange('billing_stopped', v)}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="yes" id="billing-stopped-yes" />
                <Label htmlFor="billing-stopped-yes" className="font-normal">Yes, billing has been stopped</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="no" id="billing-stopped-no" />
                <Label htmlFor="billing-stopped-no" className="font-normal">No, still actively billing</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="not_sure" id="billing-stopped-unsure" />
                <Label htmlFor="billing-stopped-unsure" className="font-normal">Not sure</Label>
              </div>
            </RadioGroup>
          </div>
        </div>
      )}

      {/* Contractor / Construction */}
      {businessType === 'contractor' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Type of contracting work?</Label>
            <Select value={answers.contracting_type || ''} onValueChange={(v) => handleChange('contracting_type', v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="residential">Residential only</SelectItem>
                <SelectItem value="commercial">Commercial only</SelectItem>
                <SelectItem value="both">Both residential and commercial</SelectItem>
                <SelectItem value="subcontractor">Subcontractor</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Average project value?</Label>
            <Select value={answers.avg_project_value || ''} onValueChange={(v) => handleChange('avg_project_value', v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="under_10k">Under $10,000</SelectItem>
                <SelectItem value="10k-50k">$10,000 - $50,000</SelectItem>
                <SelectItem value="50k-150k">$50,000 - $150,000</SelectItem>
                <SelectItem value="150k-500k">$150,000 - $500,000</SelectItem>
                <SelectItem value="over_500k">$500,000+</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      {/* Lender */}
      {businessType === 'lender' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Type of lending?</Label>
            <Select value={answers.lending_type || ''} onValueChange={(v) => handleChange('lending_type', v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="consumer">Consumer loans</SelectItem>
                <SelectItem value="commercial">Commercial/Business loans</SelectItem>
                <SelectItem value="mortgage">Mortgage lending</SelectItem>
                <SelectItem value="auto">Auto financing</SelectItem>
                <SelectItem value="mixed">Mixed portfolio</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Average loan size?</Label>
            <Select value={answers.avg_loan_size || ''} onValueChange={(v) => handleChange('avg_loan_size', v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="under_5k">Under $5,000</SelectItem>
                <SelectItem value="5k-25k">$5,000 - $25,000</SelectItem>
                <SelectItem value="25k-100k">$25,000 - $100,000</SelectItem>
                <SelectItem value="100k-500k">$100,000 - $500,000</SelectItem>
                <SelectItem value="over_500k">$500,000+</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      {/* Small Business - NEW */}
      {businessType === 'small_business' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>What type of business?</Label>
            <Select value={answers.small_business_type || ''} onValueChange={(v) => handleChange('small_business_type', v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="retail">Retail</SelectItem>
                <SelectItem value="services">Services</SelectItem>
                <SelectItem value="manufacturing">Manufacturing</SelectItem>
                <SelectItem value="wholesale">Wholesale/Distribution</SelectItem>
                <SelectItem value="food_service">Food Service/Restaurant</SelectItem>
                <SelectItem value="professional">Professional Services</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* If Other selected */}
          {answers.small_business_type === 'other' && (
            <div className="space-y-2">
              <Label>Please specify your business type</Label>
              <Input 
                value={answers.small_business_type_other || ''} 
                onChange={(e) => handleChange('small_business_type_other', e.target.value)}
                placeholder="Enter your business type"
              />
            </div>
          )}

          <div className="space-y-2">
            <Label>What is the nature of your typical debts?</Label>
            <Select value={answers.debt_nature || ''} onValueChange={(v) => handleChange('debt_nature', v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="goods_sold">Goods sold</SelectItem>
                <SelectItem value="services_rendered">Services rendered</SelectItem>
                <SelectItem value="lease_rental">Lease/rental agreements</SelectItem>
                <SelectItem value="loans_financing">Loans/financing</SelectItem>
                <SelectItem value="mixed">Mixed/various</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Average invoice/debt amount?</Label>
            <Select value={answers.avg_debt_amount || ''} onValueChange={(v) => handleChange('avg_debt_amount', v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="under_1k">Under $1,000</SelectItem>
                <SelectItem value="1k-5k">$1,000 - $5,000</SelectItem>
                <SelectItem value="5k-15k">$5,000 - $15,000</SelectItem>
                <SelectItem value="15k-50k">$15,000 - $50,000</SelectItem>
                <SelectItem value="over_50k">$50,000+</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      {/* Government Entity - NEW */}
      {businessType === 'government' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Type of government entity?</Label>
            <Select value={answers.government_type || ''} onValueChange={(v) => handleChange('government_type', v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="city">City/Municipality</SelectItem>
                <SelectItem value="county">County</SelectItem>
                <SelectItem value="state_agency">State Agency</SelectItem>
                <SelectItem value="school_district">School District</SelectItem>
                <SelectItem value="special_district">Special District/Authority</SelectItem>
                <SelectItem value="federal">Federal Agency</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* If Other selected */}
          {answers.government_type === 'other' && (
            <div className="space-y-2">
              <Label>Please specify entity type</Label>
              <Input 
                value={answers.government_type_other || ''} 
                onChange={(e) => handleChange('government_type_other', e.target.value)}
                placeholder="Enter entity type"
              />
            </div>
          )}

          <div className="space-y-2">
            <Label>What types of debts are you seeking to collect?</Label>
            <Select value={answers.government_debt_type || ''} onValueChange={(v) => handleChange('government_debt_type', v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="fines_penalties">Fines/penalties</SelectItem>
                <SelectItem value="fees_assessments">Fees/assessments</SelectItem>
                <SelectItem value="taxes">Taxes</SelectItem>
                <SelectItem value="utility_charges">Utility charges</SelectItem>
                <SelectItem value="other">Other government debts</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Approximate annual volume of uncollected debts?</Label>
            <Select value={answers.annual_uncollected_volume || ''} onValueChange={(v) => handleChange('annual_uncollected_volume', v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="under_50k">Under $50,000</SelectItem>
                <SelectItem value="50k-250k">$50,000 - $250,000</SelectItem>
                <SelectItem value="250k-1m">$250,000 - $1M</SelectItem>
                <SelectItem value="1m-5m">$1M - $5M</SelectItem>
                <SelectItem value="over_5m">$5M+</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      {/* Other Business Type - NEW */}
      {businessType === 'other' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Please describe your business type</Label>
            <Textarea 
              value={answers.other_business_description || ''} 
              onChange={(e) => handleChange('other_business_description', e.target.value)}
              placeholder="Describe your business..."
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label>What is the nature of debts you are looking to collect?</Label>
            <Textarea 
              value={answers.other_debt_nature || ''} 
              onChange={(e) => handleChange('other_debt_nature', e.target.value)}
              placeholder="Describe the nature of your debts..."
              rows={3}
            />
          </div>
        </div>
      )}
    </div>
  );
}

// Volume frequency options with labels - REMOVED single_case
export const VOLUME_CATEGORIES = {
  recurring_monthly: 'Recurring - Multiple Cases Per Month',
  recurring_quarterly: 'Recurring - Multiple Cases Per Quarter',
  high_volume_annual: 'High Volume - 50+ Cases Per Year',
  ongoing_relationship: 'Ongoing Relationship - Continuous Flow',
} as const;

// Get follow-up question based on volume category
export function getVolumeFollowUpLabel(category: string): string | null {
  switch (category) {
    case 'recurring_monthly':
      return 'Approximately how many cases per month?';
    case 'recurring_quarterly':
      return 'Approximately how many cases per quarter?';
    case 'high_volume_annual':
      return 'Approximately how many cases per year?';
    case 'ongoing_relationship':
      return 'Average monthly case flow?';
    default:
      return null;
  }
}

export function getVolumeDisplayLabel(category: string, count: number | null): string {
  const catLabel = VOLUME_CATEGORIES[category as keyof typeof VOLUME_CATEGORIES] || category;
  if (!count) return catLabel;
  
  switch (category) {
    case 'recurring_monthly':
      return `${catLabel} (~${count}/month)`;
    case 'recurring_quarterly':
      return `${catLabel} (~${count}/quarter)`;
    case 'high_volume_annual':
      return `${catLabel} (~${count}/year)`;
    case 'ongoing_relationship':
      return `${catLabel} (~${count}/month avg)`;
    default:
      return `${catLabel} (${count} cases)`;
  }
}
