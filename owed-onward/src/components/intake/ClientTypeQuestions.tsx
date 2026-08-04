import { useState, useEffect } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Building2, User, ArrowRight, Lightbulb } from "lucide-react";

interface ClientTypeQuestionsProps {
  answers: Record<string, string>;
  onChange: (answers: Record<string, string>) => void;
}

export function ClientTypeQuestions({ answers, onChange }: ClientTypeQuestionsProps) {
  const [showPartnerSuggestion, setShowPartnerSuggestion] = useState(false);

  const handleChange = (field: string, value: string, additionalChanges?: Record<string, string>) => {
    onChange({ ...answers, [field]: value, ...additionalChanges });
  };

  // Smart detection: Property manager submitting on behalf of owners
  useEffect(() => {
    const shouldSuggestPartner = 
      answers.business_type === 'property_management' && 
      answers.who_files_judgments === 'owner_does';
    
    setShowPartnerSuggestion(shouldSuggestPartner);
  }, [answers.business_type, answers.who_files_judgments]);

  const businessTypes = [
    { value: 'landlord', label: 'Landlord / Property Owner' },
    { value: 'property_management', label: 'Property Management Company' },
    { value: 'law_firm', label: 'Law Firm / Attorney' },
    { value: 'medical', label: 'Medical Practice' },
    { value: 'contractor', label: 'Contractor / Trades' },
    { value: 'small_business', label: 'Small Business' },
    { value: 'lender', label: 'Lender / Financial Institution' },
    { value: 'judgment_investor', label: 'Judgment Investor' },
    { value: 'government', label: 'Government Agency' },
    { value: 'other', label: 'Other' },
  ];

  // Condensed questions by business type
  const renderCondensedQuestions = () => {
    const businessType = answers.business_type;
    if (!businessType) return null;

    switch (businessType) {
      case 'landlord':
        return (
          <div className="space-y-4">
            <div>
              <Label>Approximately how many rental units do you own?</Label>
              <Select
                value={answers.rental_units || ''}
                onValueChange={(value) => handleChange('rental_units', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select range" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1-5">1-5 units</SelectItem>
                  <SelectItem value="6-20">6-20 units</SelectItem>
                  <SelectItem value="21-50">21-50 units</SelectItem>
                  <SelectItem value="51+">51+ units</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        );

      case 'property_management':
        return (
          <div className="space-y-4">
            <div>
              <Label>How many landlord clients do you manage properties for?</Label>
              <Select
                value={answers.landlord_clients || ''}
                onValueChange={(value) => handleChange('landlord_clients', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select range" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1-10">1-10 clients</SelectItem>
                  <SelectItem value="11-25">11-25 clients</SelectItem>
                  <SelectItem value="26-50">26-50 clients</SelectItem>
                  <SelectItem value="51+">51+ clients</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Who typically files for the judgment in eviction cases?</Label>
              <RadioGroup
                value={answers.who_files_judgments || ''}
                onValueChange={(value) => handleChange('who_files_judgments', value)}
                className="mt-2"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="pm_files" id="pm_files" />
                  <Label htmlFor="pm_files" className="font-normal cursor-pointer">
                    We file on behalf of property owners
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="owner_does" id="owner_does" />
                  <Label htmlFor="owner_does" className="font-normal cursor-pointer">
                    The property owner files (we just manage the property)
                  </Label>
                </div>
              </RadioGroup>
            </div>
          </div>
        );

      case 'law_firm':
        return (
          <div className="space-y-4">
            <div>
              <Label>What are your primary practice areas?</Label>
              <Select
                value={answers.practice_areas || ''}
                onValueChange={(value) => handleChange('practice_areas', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select primary area" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="landlord_tenant">Landlord-Tenant / Evictions</SelectItem>
                  <SelectItem value="collections">Collections / Creditors' Rights</SelectItem>
                  <SelectItem value="business_litigation">Business Litigation</SelectItem>
                  <SelectItem value="general_practice">General Practice</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        );

      case 'medical':
        return (
          <div className="space-y-4">
            <div>
              <Label>Type of medical practice</Label>
              <Select
                value={answers.practice_type || ''}
                onValueChange={(value) => handleChange('practice_type', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="physician">Physician / Medical Office</SelectItem>
                  <SelectItem value="dental">Dental Practice</SelectItem>
                  <SelectItem value="hospital">Hospital / Health System</SelectItem>
                  <SelectItem value="therapy">Physical/Occupational Therapy</SelectItem>
                  <SelectItem value="mental_health">Mental Health / Counseling</SelectItem>
                  <SelectItem value="other">Other Healthcare</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        );

      case 'contractor':
        return (
          <div className="space-y-4">
            <div>
              <Label>What type of contracting work do you do?</Label>
              <Select
                value={answers.contracting_type || ''}
                onValueChange={(value) => handleChange('contracting_type', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="general">General Contractor</SelectItem>
                  <SelectItem value="plumbing">Plumbing</SelectItem>
                  <SelectItem value="electrical">Electrical</SelectItem>
                  <SelectItem value="hvac">HVAC</SelectItem>
                  <SelectItem value="roofing">Roofing</SelectItem>
                  <SelectItem value="landscaping">Landscaping</SelectItem>
                  <SelectItem value="other">Other Trade</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        );

      case 'small_business':
        return (
          <div className="space-y-4">
            <div>
              <Label>What is the nature of your business?</Label>
              <Input
                value={answers.business_nature || ''}
                onChange={(e) => handleChange('business_nature', e.target.value)}
                placeholder="e.g., retail, services, manufacturing"
              />
            </div>
          </div>
        );

      case 'lender':
        return (
          <div className="space-y-4">
            <div>
              <Label>What type of lending do you provide?</Label>
              <Select
                value={answers.lending_type || ''}
                onValueChange={(value) => handleChange('lending_type', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="personal">Personal Loans</SelectItem>
                  <SelectItem value="business">Business Loans</SelectItem>
                  <SelectItem value="auto">Auto Financing</SelectItem>
                  <SelectItem value="mortgage">Mortgage / Real Estate</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        );

      case 'judgment_investor':
        return (
          <div className="space-y-4">
            <div>
              <Label>Approximately how many judgments are in your portfolio?</Label>
              <Select
                value={answers.portfolio_size || ''}
                onValueChange={(value) => handleChange('portfolio_size', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select range" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1-10">1-10 judgments</SelectItem>
                  <SelectItem value="11-50">11-50 judgments</SelectItem>
                  <SelectItem value="51-100">51-100 judgments</SelectItem>
                  <SelectItem value="100+">100+ judgments</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        );

      case 'government':
        return (
          <div className="space-y-4">
            <div>
              <Label>Type of government entity</Label>
              <Select
                value={answers.government_type || ''}
                onValueChange={(value) => handleChange('government_type', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="municipal">Municipal / City</SelectItem>
                  <SelectItem value="county">County</SelectItem>
                  <SelectItem value="state">State Agency</SelectItem>
                  <SelectItem value="utility">Utility District</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        );

      case 'other':
        return (
          <div className="space-y-4">
            <div>
              <Label>Please briefly describe your organization</Label>
              <Input
                value={answers.other_description || ''}
                onChange={(e) => handleChange('other_description', e.target.value)}
                placeholder="Type of organization"
              />
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Submitter Type Selection */}
      <div className="space-y-3">
        <Label className="text-base font-semibold">Are you submitting as an individual or a business?</Label>
        <div className="grid grid-cols-2 gap-4">
          <button
            type="button"
            className={`flex items-center space-x-3 p-4 border rounded-lg cursor-pointer transition-colors text-left ${
              answers.submitter_type === 'individual'
                ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                : 'border-border hover:border-primary/50'
            }`}
            onClick={() => {
              handleChange('submitter_type', 'individual', {
                business_type: '',
                rental_units: '',
                landlord_clients: '',
                who_files_judgments: '',
                practice_areas: '',
                practice_type: '',
                contracting_type: '',
                business_nature: '',
                lending_type: '',
                portfolio_size: '',
                government_type: '',
                other_description: '',
              });
            }}
          >
            <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${answers.submitter_type === 'individual' ? 'border-primary' : 'border-muted-foreground'}`}>
              {answers.submitter_type === 'individual' && <div className="w-2 h-2 rounded-full bg-primary" />}
            </div>
            <User className="h-5 w-5 text-muted-foreground" />
            <span>Individual</span>
          </button>
          <button
            type="button"
            className={`flex items-center space-x-3 p-4 border rounded-lg cursor-pointer transition-colors text-left ${
              answers.submitter_type === 'business'
                ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                : 'border-border hover:border-primary/50'
            }`}
            onClick={() => handleChange('submitter_type', 'business')}
          >
            <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${answers.submitter_type === 'business' ? 'border-primary' : 'border-muted-foreground'}`}>
              {answers.submitter_type === 'business' && <div className="w-2 h-2 rounded-full bg-primary" />}
            </div>
            <Building2 className="h-5 w-5 text-muted-foreground" />
            <span>Business / Organization</span>
          </button>
        </div>
      </div>

      {/* Business Type Selection - Only show if business selected */}
      {answers.submitter_type === 'business' && (
        <div className="space-y-3">
          <Label>What type of business or organization?</Label>
          <Select
            value={answers.business_type || ''}
            onValueChange={(value) => handleChange('business_type', value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select business type" />
            </SelectTrigger>
            <SelectContent>
              {businessTypes.map((type) => (
                <SelectItem key={type.value} value={type.value}>
                  {type.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Condensed Industry-Specific Questions */}
      {answers.submitter_type === 'business' && answers.business_type && (
        <div className="pl-4 border-l-2 border-primary/20">
          {renderCondensedQuestions()}
        </div>
      )}

      {/* Partner Program Suggestion - Smart Detection */}
      {showPartnerSuggestion && (
        <Alert className="bg-gradient-to-r from-primary/10 to-accent/10 border-primary/30">
          <Lightbulb className="h-5 w-5 text-primary" />
          <AlertDescription className="ml-2">
            <div className="space-y-3">
              <div>
                <span className="font-semibold">It looks like you're submitting on behalf of property owners who hold the judgments.</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Our Partner Program is designed for property managers who facilitate case submissions for their clients. 
                You can earn referral commissions while helping your landlords collect!
              </p>
              <div className="flex gap-3 flex-wrap">
                <Button variant="outline" size="sm" type="button" onClick={() => setShowPartnerSuggestion(false)}>
                  Continue as Regular Client
                </Button>
                <Button size="sm" asChild className="bg-primary">
                  <Link to="/become-a-partner">
                    Learn About Partner Program <ArrowRight className="h-4 w-4 ml-2" />
                  </Link>
                </Button>
              </div>
            </div>
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}