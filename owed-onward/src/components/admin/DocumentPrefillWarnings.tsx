import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertTriangle, CheckCircle2 } from "lucide-react";

interface DocumentPrefillWarningsProps {
  warnings: string[];
  employerConfidence?: number;
  bankConfidence?: number;
  addressConfidence?: number;
}

export function DocumentPrefillWarnings({
  warnings,
  employerConfidence,
  bankConfidence,
  addressConfidence
}: DocumentPrefillWarningsProps) {
  if (warnings.length === 0) {
    return (
      <Alert className="border-green-500 bg-green-50 dark:bg-green-950">
        <CheckCircle2 className="h-4 w-4 text-green-600" />
        <AlertTitle className="text-green-900 dark:text-green-100">All Data Verified</AlertTitle>
        <AlertDescription className="text-green-800 dark:text-green-200">
          Intelligence data has high confidence (≥85%). Safe to proceed with filing.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Alert variant="destructive">
      <AlertTriangle className="h-4 w-4" />
      <AlertTitle>Verification Warnings</AlertTitle>
      <AlertDescription>
        <ul className="list-disc list-inside space-y-1 mt-2">
          {warnings.map((warning, idx) => (
            <li key={idx}>{warning}</li>
          ))}
        </ul>
        <div className="mt-3 text-sm space-y-1">
          {employerConfidence !== undefined && (
            <p>Employer confidence: {(employerConfidence * 100).toFixed(0)}%</p>
          )}
          {bankConfidence !== undefined && (
            <p>Bank confidence: {(bankConfidence * 100).toFixed(0)}%</p>
          )}
          {addressConfidence !== undefined && (
            <p>Address confidence: {(addressConfidence * 100).toFixed(0)}%</p>
          )}
        </div>
        <p className="mt-3 font-medium">
          Review intelligence leads manually before filing. Consider running additional searches if confidence is low.
        </p>
      </AlertDescription>
    </Alert>
  );
}
