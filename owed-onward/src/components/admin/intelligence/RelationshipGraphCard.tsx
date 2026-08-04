import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Network, 
  User, 
  Building2, 
  Users, 
  Home,
  Lightbulb,
  ArrowRight
} from "lucide-react";

interface RelationshipGraphCardProps {
  caseId: string;
}

interface GraphNode {
  id: string;
  name: string;
  type: string;
  relationship?: string;
}

interface GraphEdge {
  from: string;
  to: string;
  relationship: string;
}

interface RelationshipGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
  insights: string[];
}

const nodeTypeConfig: Record<string, { icon: React.ComponentType<any>; color: string }> = {
  debtor: { icon: User, color: "text-primary" },
  relative: { icon: Users, color: "text-blue-500" },
  employer: { icon: Building2, color: "text-green-500" },
  business: { icon: Building2, color: "text-purple-500" },
  co_officer: { icon: Users, color: "text-amber-500" },
  co_owner: { icon: Home, color: "text-rose-500" },
};

export function RelationshipGraphCard({ caseId }: RelationshipGraphCardProps) {
  const { data: verificationScore, isLoading } = useQuery({
    queryKey: ["verification-score", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("debtor_verification_scores")
        .select("scoring_breakdown")
        .eq("case_id", caseId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!caseId,
  });

  const breakdown = verificationScore?.scoring_breakdown as any;
  const graph = breakdown?.relationship_graph as RelationshipGraph | undefined;

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-4">
          <p className="text-sm text-muted-foreground">Loading relationship graph...</p>
        </CardContent>
      </Card>
    );
  }

  if (!graph || graph.nodes.length <= 1) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Network className="h-4 w-4" />
            Relationship Graph
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            No relationships discovered yet. Run intelligence searches to build the network.
          </p>
        </CardContent>
      </Card>
    );
  }

  const nonDebtorNodes = graph.nodes.filter(n => n.type !== 'debtor');

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Network className="h-4 w-4" />
          Relationship Graph
          <Badge variant="secondary" className="text-xs">Enhancement #3</Badge>
          <Badge variant="outline" className="text-xs ml-auto">
            {nonDebtorNodes.length} connection{nonDebtorNodes.length !== 1 ? 's' : ''}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Node List */}
        <div className="space-y-2">
          {nonDebtorNodes.map((node, idx) => {
            const config = nodeTypeConfig[node.type] || { icon: User, color: "text-muted-foreground" };
            const Icon = config.icon;
            const edge = graph.edges.find(e => e.to === node.id);
            
            return (
              <div key={idx} className="flex items-center gap-2 p-2 bg-muted/50 rounded-lg">
                <Icon className={`h-4 w-4 ${config.color} shrink-0`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{node.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {node.relationship || edge?.relationship || node.type}
                  </p>
                </div>
                <Badge variant="outline" className="text-xs shrink-0">
                  {node.type.replace('_', ' ')}
                </Badge>
              </div>
            );
          })}
        </div>

        {/* Insights */}
        {graph.insights && graph.insights.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <Lightbulb className="h-3 w-3" />
              AI Insights
            </p>
            {graph.insights.map((insight, idx) => (
              <Alert key={idx} className="py-2">
                <AlertDescription className="text-xs flex items-start gap-2">
                  <ArrowRight className="h-3 w-3 mt-0.5 shrink-0 text-primary" />
                  {insight}
                </AlertDescription>
              </Alert>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
