import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { 
  User, 
  Briefcase, 
  MapPin, 
  Home, 
  Building2, 
  Share2, 
  Scale, 
  CreditCard,
  Car,
  Users
} from "lucide-react";

interface FieldConfidenceCardProps {
  caseId: string;
}

interface FieldConfidence {
  score: number;
  status: string;
  count: number;
  verified_count?: number;
  asset_count?: number;
}

const fieldConfig: Record<string, { label: string; icon: React.ComponentType<any> }> = {
  identity: { label: "Identity", icon: User },
  employment: { label: "Employment", icon: Briefcase },
  address: { label: "Address", icon: MapPin },
  property_ownership: { label: "Property", icon: Home },
  business_association: { label: "Business", icon: Building2 },
  social_intel: { label: "Social Intel", icon: Share2 },
  legal_intel: { label: "Legal Intel", icon: Scale },
  bank_financial: { label: "Bank/Financial", icon: CreditCard },
  vehicle: { label: "Vehicles", icon: Car },
  relationships: { label: "Relationships", icon: Users },
};

export function FieldConfidenceCard({ caseId }: FieldConfidenceCardProps) {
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
  const fieldConfidences = breakdown?.field_confidences as Record<string, FieldConfidence> | undefined;

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-4">
          <p className="text-sm text-muted-foreground">Loading field confidence...</p>
        </CardContent>
      </Card>
    );
  }

  if (!fieldConfidences) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Field-by-Field Confidence</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Run verification scoring to see field confidences.</p>
        </CardContent>
      </Card>
    );
  }

  const getScoreColor = (score: number) => {
    if (score >= 70) return "text-green-600 dark:text-green-400";
    if (score >= 40) return "text-yellow-600 dark:text-yellow-400";
    return "text-red-600 dark:text-red-400";
  };

  const getProgressColor = (score: number) => {
    if (score >= 70) return "bg-green-500";
    if (score >= 40) return "bg-yellow-500";
    return "bg-red-500";
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'verified':
        return <Badge className="bg-green-500 text-xs">Verified</Badge>;
      case 'suggested':
        return <Badge className="bg-amber-500 text-xs">Suggested</Badge>;
      case 'pending':
        return <Badge variant="outline" className="text-xs">Pending</Badge>;
      default:
        return <Badge variant="secondary" className="text-xs">None</Badge>;
    }
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          Field-by-Field Confidence
          <Badge variant="secondary" className="text-xs">Enhancement #10</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {Object.entries(fieldConfig).map(([key, config]) => {
          const field = fieldConfidences[key];
          if (!field) return null;
          
          const Icon = config.icon;
          
          return (
            <div key={key} className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <Icon className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">{config.label}</span>
                  {field.count > 0 && (
                    <span className="text-xs text-muted-foreground">
                      ({field.count} lead{field.count !== 1 ? 's' : ''})
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className={`font-semibold text-sm ${getScoreColor(field.score)}`}>
                    {field.score}%
                  </span>
                  {getStatusBadge(field.status)}
                </div>
              </div>
              <Progress value={field.score} className={`h-1.5 ${getProgressColor(field.score)}`} />
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
