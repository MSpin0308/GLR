import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Building, Scale, ExternalLink, Phone, MapPin, BookmarkPlus, CheckCircle2, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface JurisdictionInfoCardProps {
  leads: any[];
  isLoading: boolean;
  caseId?: string;
  county?: string;
  state?: string;
  onRolodexSaved?: () => void;
}

export function JurisdictionInfoCard({ 
  leads, 
  isLoading, 
  caseId, 
  county, 
  state,
  onRolodexSaved 
}: JurisdictionInfoCardProps) {
  const [savingCourt, setSavingCourt] = useState(false);
  const [savingSheriff, setSavingSheriff] = useState(false);
  const [courtSavedToRolodex, setCourtSavedToRolodex] = useState(false);
  const [sheriffSavedToRolodex, setSheriffSavedToRolodex] = useState(false);

  const courtLeads = leads?.filter(l => l.lead_type === "court_info") || [];
  const sheriffLeads = leads?.filter(l => l.lead_type === "sheriff_info") || [];

  const hasJurisdictionInfo = courtLeads.length > 0 || sheriffLeads.length > 0;

  const saveToRolodex = async (type: 'court' | 'sheriff') => {
    if (!caseId || !county || !state) {
      toast.error("Missing case information for Rolodex save");
      return;
    }

    const isCourt = type === 'court';
    const setSaving = isCourt ? setSavingCourt : setSavingSheriff;
    const setSaved = isCourt ? setCourtSavedToRolodex : setSheriffSavedToRolodex;
    const lead = isCourt ? courtLeads[0] : sheriffLeads[0];
    
    if (!lead) {
      toast.error(`No ${type} information to save`);
      return;
    }

    setSaving(true);
    try {
      const { data: user } = await supabase.auth.getUser();
      
      // Call the lookup function with save_to_rolodex flag
      const response = await supabase.functions.invoke('lookup-court-sheriff', {
        body: { 
          case_id: caseId, 
          county, 
          state, 
          user_id: user.user?.id,
          save_to_rolodex: true
        }
      });

      if (response.error) throw response.error;
      if (response.data?.error) throw new Error(response.data.error);

      setSaved(true);
      toast.success(`${isCourt ? 'Court' : 'Sheriff'} saved to Rolodex successfully`);
      onRolodexSaved?.();
    } catch (error: any) {
      console.error('Error saving to Rolodex:', error);
      toast.error(error.message || `Failed to save ${type} to Rolodex`);
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Scale className="h-4 w-4" />
            Jurisdiction Info
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-20 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (!hasJurisdictionInfo) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Scale className="h-4 w-4" />
            Jurisdiction Info
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            No court/sheriff info found. Run Court/Sheriff Lookup to find this information.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Scale className="h-4 w-4" />
          Jurisdiction Info
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Court Information */}
        {courtLeads.map((lead) => {
          const data = lead.data as any;
          return (
            <div key={lead.id} className="p-3 bg-muted rounded-lg space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Building className="h-4 w-4 text-primary" />
                  <span className="font-medium text-sm">Court</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={lead.confidence_score >= 0.85 ? "default" : "secondary"}>
                    {Math.round((lead.confidence_score || 0) * 100)}%
                  </Badge>
                  {courtSavedToRolodex ? (
                    <Badge variant="outline" className="text-green-600 border-green-600">
                      <CheckCircle2 className="h-3 w-3 mr-1" />
                      In Rolodex
                    </Badge>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => saveToRolodex('court')}
                      disabled={savingCourt}
                      className="h-6 text-xs"
                    >
                      {savingCourt ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <>
                          <BookmarkPlus className="h-3 w-3 mr-1" />
                          Save to Rolodex
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </div>
              <p className="font-medium">{data?.name || "Unknown Court"}</p>
              {data?.address && (
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {data.address}
                </p>
              )}
              {data?.phone && (
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Phone className="h-3 w-3" />
                  {data.phone}
                </p>
              )}
              {data?.fax && (
                <p className="text-xs text-muted-foreground">
                  Fax: {data.fax}
                </p>
              )}
              {data?.website && (
                <a 
                  href={data.website} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-xs text-primary hover:underline flex items-center gap-1"
                >
                  <ExternalLink className="h-3 w-3" />
                  Website
                </a>
              )}
            </div>
          );
        })}

        {/* Sheriff Information */}
        {sheriffLeads.map((lead) => {
          const data = lead.data as any;
          return (
            <div key={lead.id} className="p-3 bg-muted rounded-lg space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Scale className="h-4 w-4 text-primary" />
                  <span className="font-medium text-sm">Sheriff</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={lead.confidence_score >= 0.85 ? "default" : "secondary"}>
                    {Math.round((lead.confidence_score || 0) * 100)}%
                  </Badge>
                  {sheriffSavedToRolodex ? (
                    <Badge variant="outline" className="text-green-600 border-green-600">
                      <CheckCircle2 className="h-3 w-3 mr-1" />
                      In Rolodex
                    </Badge>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => saveToRolodex('sheriff')}
                      disabled={savingSheriff}
                      className="h-6 text-xs"
                    >
                      {savingSheriff ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <>
                          <BookmarkPlus className="h-3 w-3 mr-1" />
                          Save to Rolodex
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </div>
              <p className="font-medium">{data?.department_name || "Unknown Sheriff"}</p>
              {data?.address && (
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {data.address}
                </p>
              )}
              {data?.phone && (
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Phone className="h-3 w-3" />
                  {data.phone}
                </p>
              )}
              {data?.fax && (
                <p className="text-xs text-muted-foreground">
                  Fax: {data.fax}
                </p>
              )}
              {data?.website && (
                <a 
                  href={data.website} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-xs text-primary hover:underline flex items-center gap-1"
                >
                  <ExternalLink className="h-3 w-3" />
                  Website
                </a>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
