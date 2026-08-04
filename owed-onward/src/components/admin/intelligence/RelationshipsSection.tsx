import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, CheckCircle2, Circle } from "lucide-react";
import { IntelligenceEntryCard } from "./IntelligenceEntryCard";

interface RelationshipsSectionProps {
  relationshipLeads: any[];
}

const RELATIONSHIP_CHECKLIST = [
  { key: "spouse", label: "Current Spouse" },
  { key: "ex_spouse", label: "Ex-Spouse" },
  { key: "roommate", label: "Roommates / Co-habitants" },
  { key: "business_partner", label: "Business Partners" },
  { key: "associate", label: "Associates" },
  { key: "parent", label: "Parents" },
  { key: "sibling", label: "Siblings" },
  { key: "child", label: "Children (adult)" },
  { key: "co_owner", label: "Co-owners on Property" },
];

export function RelationshipsSection({ relationshipLeads }: RelationshipsSectionProps) {
  // Check which relationship types we found
  const foundTypes = new Set<string>();
  relationshipLeads.forEach(lead => {
    const data = lead.data || {};
    if (data.relationship_type) {
      const relType = data.relationship_type.toLowerCase();
      if (relType.includes('spouse') && !relType.includes('ex')) foundTypes.add('spouse');
      if (relType.includes('ex-spouse') || relType.includes('former spouse')) foundTypes.add('ex_spouse');
      if (relType.includes('roommate') || relType.includes('cohabit')) foundTypes.add('roommate');
      if (relType.includes('business') || relType.includes('partner')) foundTypes.add('business_partner');
      if (relType.includes('associate')) foundTypes.add('associate');
      if (relType.includes('parent') || relType.includes('mother') || relType.includes('father')) foundTypes.add('parent');
      if (relType.includes('sibling') || relType.includes('brother') || relType.includes('sister')) foundTypes.add('sibling');
      if (relType.includes('child') || relType.includes('son') || relType.includes('daughter')) foundTypes.add('child');
      if (relType.includes('co-owner')) foundTypes.add('co_owner');
    }
    // Also check lead_type for categorization
    if (lead.lead_type === 'relative') foundTypes.add('parent'); // Mark at least one family found
    if (lead.lead_type === 'associate') foundTypes.add('associate');
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5 text-primary" />
          Relationships & Network
          {relationshipLeads.length > 0 && (
            <Badge variant="secondary">{relationshipLeads.length}</Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Always show checklist */}
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground font-medium mb-2">Relationship types to identify:</p>
          {RELATIONSHIP_CHECKLIST.map((item) => {
            const found = foundTypes.has(item.key);
            return (
              <div key={item.key} className="flex items-center gap-2">
                {found ? (
                  <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                ) : (
                  <Circle className="h-4 w-4 text-muted-foreground/50 shrink-0" />
                )}
                <span className={`text-sm ${found ? '' : 'text-muted-foreground/70'}`}>
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Show found relationships */}
        {relationshipLeads.length > 0 && (
          <div className="mt-4 pt-4 border-t space-y-3">
            <p className="text-xs text-muted-foreground font-medium">Found Relationships:</p>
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
              />
            ))}
          </div>
        )}

        <div className="mt-4 p-3 bg-muted/50 rounded-lg">
          <p className="text-xs text-muted-foreground">
            <strong>Why this matters:</strong> Relatives and associates can help locate debtors who have moved. 
            They may also reveal assets hidden under someone else's name (spouse, business partner, co-owner on property).
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
