import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { LegalModal } from "@/components/legal/LegalModal";

interface TermsAgreementCheckboxProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  error?: string;
}

export function TermsAgreementCheckbox({ 
  checked, 
  onCheckedChange,
  error 
}: TermsAgreementCheckboxProps) {
  const [termsOpen, setTermsOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [dpaOpen, setDpaOpen] = useState(false);

  return (
    <div className="space-y-2">
      <div className="flex items-start space-x-3 p-4 rounded-lg border bg-muted/30">
        <Checkbox
          id="terms-agreement"
          checked={checked}
          onCheckedChange={(checkedState) => onCheckedChange(checkedState === true)}
          className="mt-1"
        />
        <Label 
          htmlFor="terms-agreement" 
          className="text-sm leading-relaxed cursor-pointer font-normal text-muted-foreground"
        >
          I agree that Great Lakes Recovery Solutions may contact me by phone, email, or text regarding my submission. I also agree to the{" "}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              setTermsOpen(true);
            }}
            className="underline text-primary hover:text-primary/80 font-medium"
          >
            Terms of Service
          </button>
          ,{" "}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              setPrivacyOpen(true);
            }}
            className="underline text-primary hover:text-primary/80 font-medium"
          >
            Privacy Policy
          </button>
          , and{" "}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              setDpaOpen(true);
            }}
            className="underline text-primary hover:text-primary/80 font-medium"
          >
            Data Processing Addendum
          </button>
          . Standard messaging rates may apply.
        </Label>
      </div>
      
      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}

      <LegalModal type="terms" open={termsOpen} onOpenChange={setTermsOpen} />
      <LegalModal type="privacy" open={privacyOpen} onOpenChange={setPrivacyOpen} />
      <LegalModal type="dpa" open={dpaOpen} onOpenChange={setDpaOpen} />
    </div>
  );
}
