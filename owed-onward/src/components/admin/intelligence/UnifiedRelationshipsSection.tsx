import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Users, CheckCircle2, Circle, Plus, Search, Loader2 } from "lucide-react";
import { IntelligenceEntryCard } from "./IntelligenceEntryCard";

interface UnifiedRelationshipsSectionProps {
  leads: any[];
  onAddManual: () => void;
  onSearch?: (searchType: string, functionName: string) => void;
  searchLoading?: string | null;
  onVerify?: (lead: any) => void;
  onReject?: (lead: any) => void;
  onRevertToPending?: (id: string) => void;
}

const RELATIONSHIP_CHECKLIST = [
  { key: "spouse", label: "Spouse" },
  { key: "ex_spouse", label: "Ex-Spouse" },
  { key: "business_partner", label: "Business Partner" },
  { key: "parent", label: "Parents" },
  { key: "sibling", label: "Siblings" },
  { key: "associate", label: "Associates" },
];

export function UnifiedRelationshipsSection({ 
  leads,
  onAddManual,
  onSearch,
  searchLoading,
  onVerify,
  onReject,
  onRevertToPending
}: UnifiedRelationshipsSectionProps) {
  const relationshipLeads = leads?.filter(l => 
    ['family', 'relative', 'associate', 'spouse'].includes(l.lead_type)
  ) || [];

  // Check which types we found
  const foundTypes = new Set<string>();
  relationshipLeads.forEach(lead => {
    const data = lead.data || {};
    if (data.relationship_type) {
      const relType = data.relationship_type.toLowerCase();
      if (relType.includes('spouse') && !relType.includes('ex')) foundTypes.add('spouse');
      if (relType.includes('ex-spouse') || relType.includes('former')) foundTypes.add('ex_spouse');
      if (relType.includes('business') || relType.includes('partner')) foundTypes.add('business_partner');
      if (relType.includes('parent') || relType.includes('mother') || relType.includes('father')) foundTypes.add('parent');
      if (relType.includes('sibling') || relType.includes('brother') || relType.includes('sister')) foundTypes.add('sibling');
      if (relType.includes('associate')) foundTypes.add('associate');
    }
    if (lead.lead_type === 'relative') foundTypes.add('parent');
    if (lead.lead_type === 'associate') foundTypes.add('associate');
  });

  const needsReviewCount = relationshipLeads.filter(l => l.status === 'pending' || l.status === 'suggested').length;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5 text-primary" />
          Relationships
          {relationshipLeads.length > 0 && (
            <Badge variant="secondary">{relationshipLeads.length}</Badge>
          )}
          {needsReviewCount > 0 && (
            <Badge variant="destructive" className="bg-amber-500">{needsReviewCount} review</Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Action Buttons */}
        <div className="flex gap-2">
          {onSearch && (
            <Button 
              variant="outline" 
              size="sm"
              className="flex-1"
              onClick={() => onSearch("Relationships", "osint-relationships-search")}
              disabled={searchLoading === "osint-relationships-search"}
            >
              {searchLoading === "osint-relationships-search" ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Search className="h-4 w-4 mr-2" />
              )}
              Search Relationships
            </Button>
          )}
          <Button 
            variant="outline" 
            size="sm"
            onClick={onAddManual}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Relationship
          </Button>
        </div>

        {/* Checklist */}
        <div className="space-y-1.5 pt-2 border-t">
          <p className="text-xs text-muted-foreground font-medium mb-2">Relationship types:</p>
          <div className="grid grid-cols-2 gap-1">
            {RELATIONSHIP_CHECKLIST.map((item) => {
              const found = foundTypes.has(item.key);
              return (
                <div key={item.key} className="flex items-center gap-1.5">
                  {found ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-green-500 shrink-0" />
                  ) : (
                    <Circle className="h-3.5 w-3.5 text-muted-foreground/50 shrink-0" />
                  )}
                  <span className={`text-xs ${found ? '' : 'text-muted-foreground/70'}`}>
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Show found relationships */}
        {relationshipLeads.length > 0 && (
          <div className="pt-3 border-t space-y-2 max-h-60 overflow-y-auto">
            <p className="text-xs text-muted-foreground font-medium">Found:</p>
            {relationshipLeads.map((lead) => (
              <IntelligenceEntryCard
                key={lead.id}
                entry={{
                  id: lead.id,
                  lead_type: lead.lead_type || 'relative',
                  data: lead.data || {},
                  source: lead.source,
                  confidence_score: lead.confidence_score,
                  status: lead.status,
                  created_at: lead.created_at
                }}
                onVerify={onVerify}
                onReject={onReject}
                onRevertToPending={onRevertToPending}
              />
            ))}
          </div>
        )}

        <div className="p-2 bg-muted/50 rounded-lg">
          <p className="text-xs text-muted-foreground">
            Relatives and associates help locate debtors and may reveal hidden assets.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
