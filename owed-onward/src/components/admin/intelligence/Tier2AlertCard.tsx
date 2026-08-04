import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, ExternalLink, FileText } from "lucide-react";

interface Tier2AlertCardProps {
  compositeScore: number;
  debtorName: string;
  debtorState: string;
  onOpenTracersForm: () => void;
}

export function Tier2AlertCard({ compositeScore, debtorName, debtorState, onOpenTracersForm }: Tier2AlertCardProps) {
  if (compositeScore >= 70) return null;

  const tracersUrl = `https://www.tracersinfo.com/?query=${encodeURIComponent(debtorName)}&state=${debtorState}`;

  return (
    <Card className="border-yellow-500/50 bg-yellow-500/10">
      <CardContent className="pt-6">
        <Alert className="border-yellow-500/50">
          <AlertTriangle className="h-5 w-5 text-yellow-600" />
          <AlertDescription>
            <div className="space-y-3">
              <div>
                <p className="font-semibold text-yellow-900 dark:text-yellow-100">
                  Tier 1 Results Insufficient (Score: {compositeScore}/100)
                </p>
                <p className="text-sm text-yellow-800 dark:text-yellow-200 mt-1">
                  Consider using Tier 2 skip-tracing to find additional leads and verify existing information.
                </p>
              </div>
              
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.open(tracersUrl, '_blank')}
                  className="border-yellow-500/50"
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Open Tracers.com
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onOpenTracersForm}
                  className="border-yellow-500/50"
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Manual Entry Form
                </Button>
              </div>

              <div className="text-xs text-yellow-700 dark:text-yellow-300 space-y-1">
                <p><strong>What Tier 2 Provides:</strong></p>
                <ul className="list-disc list-inside space-y-0.5 ml-2">
                  <li>Comprehensive address history (past 20+ years)</li>
                  <li>All phone numbers (mobile, landline, VOIP)</li>
                  <li>Relatives and associates with contact info</li>
                  <li>Vehicle ownership records (make, model, VIN)</li>
                  <li>Bankruptcy and legal history</li>
                  <li>Employment verification</li>
                </ul>
                <p className="mt-2"><strong>Cost:</strong> ~$0.50-$3 per search</p>
              </div>
            </div>
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}