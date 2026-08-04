import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { CheckCircle2, AlertCircle, Lightbulb, Globe, MapPin, Shield, ChevronDown } from "lucide-react";

interface SearchCapabilitiesCardProps {
  knownState?: string;
  searchResults?: {
    searches_conducted?: string[];
    searches_not_available?: string[];
    tier2_recommendation?: string;
  };
}

export function SearchCapabilitiesCard({ knownState, searchResults }: SearchCapabilitiesCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const neighboringStatesMap: Record<string, string[]> = {
    'WI': ['MI', 'IN', 'IL', 'MN', 'IA'],
    'MI': ['WI', 'IN', 'OH', 'IL'],
    'IN': ['MI', 'IL', 'OH', 'KY', 'WI'],
    'IL': ['WI', 'IN', 'MO', 'IA', 'MI', 'KY'],
    'MN': ['WI', 'IA', 'ND', 'SD'],
    'OH': ['MI', 'IN', 'PA', 'WV', 'KY'],
    'IA': ['WI', 'IL', 'MN', 'MO', 'NE', 'SD'],
    'MO': ['IL', 'KY', 'TN', 'AR', 'KS', 'NE', 'IA'],
    'KY': ['IN', 'OH', 'WV', 'VA', 'TN', 'MO', 'IL'],
  };

  const neighbors = knownState ? neighboringStatesMap[knownState] || [] : [];

  return (
    <Card className="border-border/50">
      <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
        <CollapsibleTrigger asChild>
          <CardHeader className="py-2 cursor-pointer hover:bg-muted/50 transition-colors">
            <CardTitle className="text-sm font-medium flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-primary" />
                Search Strategy
              </span>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0">Phase 1: Nationwide</Badge>
                  <span>→</span>
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0">Phase 2: {neighbors.join(', ') || 'Neighbors'}</Badge>
                  <span>→</span>
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0">Phase 3: {knownState || 'Known'}</Badge>
                </div>
                <ChevronDown className={`h-4 w-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
              </div>
            </CardTitle>
          </CardHeader>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <CardContent className="pt-0 pb-3 space-y-3">
            {/* Tier 1 Searches */}
            <div className="flex flex-wrap gap-1">
              {['Address', 'Employment', 'Property', 'Social', 'Legal', 'Relationships', 'Vehicles', 'Bank'].map((s, i) => (
                <Badge key={i} variant="secondary" className="text-[10px] bg-green-500/10 text-green-700">
                  <CheckCircle2 className="h-2.5 w-2.5 mr-1" />{s}
                </Badge>
              ))}
            </div>
            
            {/* Not Available */}
            <div className="flex flex-wrap gap-1">
              {['USPS Forwarding', 'Voter Reg', 'Credit Header'].map((s, i) => (
                <Badge key={i} variant="outline" className="text-[10px] text-amber-600 border-amber-500/30">
                  <AlertCircle className="h-2.5 w-2.5 mr-1" />{s}
                </Badge>
              ))}
            </div>

            {/* Tier Benefits */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2 bg-blue-500/5 rounded border border-blue-500/20">
                <div className="font-medium text-blue-700 dark:text-blue-400 flex items-center gap-1 mb-1">
                  <Lightbulb className="h-3 w-3" /> Tier 2 (Tracers)
                </div>
                <div className="text-muted-foreground text-[10px]">Address history, phones, relatives, vehicles</div>
              </div>
              <div className="p-2 bg-purple-500/5 rounded border border-purple-500/20">
                <div className="font-medium text-purple-700 dark:text-purple-400 flex items-center gap-1 mb-1">
                  <Shield className="h-3 w-3" /> Tier 3 (TLO)
                </div>
                <div className="text-muted-foreground text-[10px]">SSN verify, employment confirm, bank affiliations</div>
              </div>
            </div>
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}
