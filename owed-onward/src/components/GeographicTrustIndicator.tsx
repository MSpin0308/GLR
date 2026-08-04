import { MapPin, Scale, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface GeographicTrustIndicatorProps {
  state: string;
  counties: string[];
  courts?: string[];
}

const stateInfo: Record<string, { fullName: string; license: string }> = {
  MI: { fullName: "Michigan", license: "Licensed and bonded in Michigan" },
  IN: { fullName: "Indiana", license: "Licensed and bonded in Indiana" },
  IL: { fullName: "Illinois", license: "Licensed and bonded in Illinois" },
  WI: { fullName: "Wisconsin", license: "Licensed and bonded in Wisconsin" },
  MN: { fullName: "Minnesota", license: "Licensed and bonded in Minnesota" },
};

export default function GeographicTrustIndicator({ state, counties, courts }: GeographicTrustIndicatorProps) {
  const info = stateInfo[state] || { fullName: state, license: `Licensed in ${state}` };

  return (
    <div className="bg-primary/5 border border-primary/20 rounded-lg p-6">
      <div className="flex items-start gap-4">
        <div className="shrink-0">
          <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
            <MapPin className="w-6 h-6 text-primary" />
          </div>
        </div>
        <div className="flex-1">
          <h3 className="font-bold text-lg mb-2">Local {info.fullName} Coverage</h3>
          
          <div className="space-y-3">
            <div>
              <Badge variant="secondary" className="mb-2">
                <CheckCircle2 className="w-3 h-3 mr-1" />
                {info.license}
              </Badge>
              <p className="text-sm text-muted-foreground">
                Serving <span className="font-semibold text-foreground">{counties.slice(0, 3).join(", ")}</span>
                {counties.length > 3 && ` and ${counties.length - 3} more counties`} in {info.fullName}
              </p>
            </div>

            {courts && courts.length > 0 && (
              <div className="flex items-start gap-2">
                <Scale className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                <p className="text-sm text-muted-foreground">
                  Experienced with {courts.slice(0, 2).join(", ")}
                  {courts.length > 2 && " and other local courts"}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
