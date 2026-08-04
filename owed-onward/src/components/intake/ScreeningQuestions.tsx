import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { MapPin, Briefcase, AlertTriangle, History } from "lucide-react";

export interface ScreeningAnswers {
  knowsDebtorAddress: string;
  knowsDebtorEmployer: string;
  debtorBankruptcyStatus: string;
  previousCollectionAttempts: boolean;
}

interface ScreeningQuestionsProps {
  values: ScreeningAnswers;
  onChange: (values: ScreeningAnswers) => void;
  isMultiple?: boolean; // true for bulk/multiple judgment submissions
}

export function ScreeningQuestions({ values, onChange, isMultiple = false }: ScreeningQuestionsProps) {
  const handleChange = (field: keyof ScreeningAnswers, value: string | boolean) => {
    onChange({ ...values, [field]: value });
  };

  // Singular vs plural labels
  const debtorLabel = isMultiple ? "debtors'" : "debtor's";
  const debtorSubject = isMultiple ? "the debtors" : "the debtor";
  const debtorVerb = isMultiple ? "are" : "is";
  const haveHas = isMultiple ? "Have any of the debtors" : "Has the debtor";
  const thisThese = isMultiple ? "these judgments" : "this judgment";

  return (
    <div className="space-y-5">
      {/* Know debtor's current address */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-primary" />
          <Label className="font-medium">Do you know the {debtorLabel} current address{isMultiple ? "es" : ""}?</Label>
        </div>
        <RadioGroup
          value={values.knowsDebtorAddress}
          onValueChange={(value) => handleChange("knowsDebtorAddress", value)}
          className="flex gap-4"
        >
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="yes" id="address-yes" />
            <Label htmlFor="address-yes" className="font-normal cursor-pointer">{isMultiple ? "Yes, for most" : "Yes"}</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="no" id="address-no" />
            <Label htmlFor="address-no" className="font-normal cursor-pointer">No</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="unsure" id="address-unsure" />
            <Label htmlFor="address-unsure" className="font-normal cursor-pointer">{isMultiple ? "Some" : "Unsure"}</Label>
          </div>
        </RadioGroup>
      </div>

      {/* Know debtor's employer */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Briefcase className="h-4 w-4 text-primary" />
          <Label className="font-medium">Do you know where {debtorSubject} {debtorVerb} currently employed?</Label>
        </div>
        <RadioGroup
          value={values.knowsDebtorEmployer}
          onValueChange={(value) => handleChange("knowsDebtorEmployer", value)}
          className="flex gap-4"
        >
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="yes" id="employer-yes" />
            <Label htmlFor="employer-yes" className="font-normal cursor-pointer">{isMultiple ? "Yes, for most" : "Yes"}</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="no" id="employer-no" />
            <Label htmlFor="employer-no" className="font-normal cursor-pointer">No</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="unsure" id="employer-unsure" />
            <Label htmlFor="employer-unsure" className="font-normal cursor-pointer">{isMultiple ? "Some" : "Unsure"}</Label>
          </div>
        </RadioGroup>
      </div>

      {/* Bankruptcy status */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-primary" />
          <Label className="font-medium">{haveHas} filed for bankruptcy?</Label>
        </div>
        <RadioGroup
          value={values.debtorBankruptcyStatus}
          onValueChange={(value) => handleChange("debtorBankruptcyStatus", value)}
          className="flex gap-4"
        >
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="yes" id="bankruptcy-yes" />
            <Label htmlFor="bankruptcy-yes" className="font-normal cursor-pointer">{isMultiple ? "Yes, some have" : "Yes"}</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="no" id="bankruptcy-no" />
            <Label htmlFor="bankruptcy-no" className="font-normal cursor-pointer">No</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="unknown" id="bankruptcy-unknown" />
            <Label htmlFor="bankruptcy-unknown" className="font-normal cursor-pointer">Unknown</Label>
          </div>
        </RadioGroup>
      </div>

      {/* Previous collection attempts */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-primary" />
          <Label className="font-medium">Have you tried to collect on {thisThese} before?</Label>
        </div>
        <RadioGroup
          value={values.previousCollectionAttempts ? "yes" : "no"}
          onValueChange={(value) => handleChange("previousCollectionAttempts", value === "yes")}
          className="flex gap-4"
        >
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="yes" id="collection-yes" />
            <Label htmlFor="collection-yes" className="font-normal cursor-pointer">Yes</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="no" id="collection-no" />
            <Label htmlFor="collection-no" className="font-normal cursor-pointer">No</Label>
          </div>
        </RadioGroup>
      </div>
    </div>
  );
}
