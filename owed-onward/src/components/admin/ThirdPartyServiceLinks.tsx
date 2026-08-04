import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ExternalLink, Search, Briefcase, Building2, Scale, FileSearch } from "lucide-react";

interface ThirdPartyServiceLinksProps {
  judgmentState?: string;
  debtorName?: string;
}

const services = [
  {
    name: "TLO / TransUnion",
    description: "Skip tracing & asset search",
    icon: Search,
    url: "https://www.tlo.com/",
    category: "skiptracing"
  },
  {
    name: "LexisNexis",
    description: "Comprehensive background",
    icon: FileSearch,
    url: "https://www.lexisnexis.com/",
    category: "skiptracing"
  },
  {
    name: "Work Number",
    description: "Employment verification",
    icon: Briefcase,
    url: "https://www.theworknumber.com/",
    category: "employment"
  },
  {
    name: "Thomas & Company",
    description: "Employment verification",
    icon: Briefcase,
    url: "https://www.thomasandcompany.com/",
    category: "employment"
  },
  {
    name: "PACER",
    description: "Federal bankruptcy search",
    icon: Scale,
    url: "https://www.pacer.uscourts.gov/",
    category: "court"
  }
];

// State court e-filing URLs
const stateCourtUrls: Record<string, { name: string; url: string }> = {
  MI: { name: "Michigan Courts", url: "https://www.courts.michigan.gov/c/e-filing/" },
  IL: { name: "Illinois Courts", url: "https://www.illinoiscourts.gov/efiling/" },
  IN: { name: "Indiana Courts", url: "https://www.in.gov/courts/iocs/" },
  WI: { name: "Wisconsin Courts", url: "https://www.wicourts.gov/ecourts/index.htm" },
  MN: { name: "Minnesota Courts", url: "https://www.mncourts.gov/efile" }
};

export function ThirdPartyServiceLinks({ judgmentState, debtorName }: ThirdPartyServiceLinksProps) {
  const stateCourt = judgmentState ? stateCourtUrls[judgmentState] : null;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <ExternalLink className="h-5 w-5" />
          Third-Party Research Services
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2">
          {services.map((service) => {
            const Icon = service.icon;
            return (
              <Button
                key={service.name}
                variant="outline"
                className="h-auto py-3 flex flex-col items-center gap-1 text-xs"
                onClick={() => window.open(service.url, "_blank")}
              >
                <Icon className="h-5 w-5 text-muted-foreground" />
                <span className="font-medium">{service.name}</span>
                <span className="text-muted-foreground text-[10px]">{service.description}</span>
              </Button>
            );
          })}
          
          {stateCourt && (
            <Button
              variant="outline"
              className="h-auto py-3 flex flex-col items-center gap-1 text-xs"
              onClick={() => window.open(stateCourt.url, "_blank")}
            >
              <Building2 className="h-5 w-5 text-muted-foreground" />
              <span className="font-medium">{stateCourt.name}</span>
              <span className="text-muted-foreground text-[10px]">State court e-filing</span>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
