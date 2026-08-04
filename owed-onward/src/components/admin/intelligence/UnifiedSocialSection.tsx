import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Share2, CheckCircle2, Circle, Loader2, Plus } from "lucide-react";
import { IntelligenceEntryCard } from "./IntelligenceEntryCard";

interface UnifiedSocialSectionProps {
  leads: any[];
  onSearch: (searchType: string, functionName: string) => Promise<void>;
  onAddManual: () => void;
  searchLoading: string | null;
  onVerify?: (lead: any) => void;
  onReject?: (lead: any) => void;
  onRevertToPending?: (id: string) => void;
}

const PLATFORM_CHECKLIST = [
  { key: "facebook", label: "Facebook" },
  { key: "instagram", label: "Instagram" },
  { key: "linkedin", label: "LinkedIn" },
  { key: "twitter", label: "Twitter/X" },
  { key: "tiktok", label: "TikTok" },
  { key: "youtube", label: "YouTube" },
];

export function UnifiedSocialSection({ 
  leads, 
  onSearch,
  onAddManual,
  searchLoading,
  onVerify,
  onReject,
  onRevertToPending
}: UnifiedSocialSectionProps) {
  const socialLeads = leads?.filter(l => l.lead_type === 'social_profile') || [];

  // Check which platforms we found
  const foundPlatforms = new Set<string>();
  socialLeads.forEach(lead => {
    const data = lead.data || {};
    if (data.platform) foundPlatforms.add(data.platform.toLowerCase());
    if (data.url) {
      const url = data.url.toLowerCase();
      if (url.includes('facebook')) foundPlatforms.add('facebook');
      if (url.includes('instagram')) foundPlatforms.add('instagram');
      if (url.includes('linkedin')) foundPlatforms.add('linkedin');
      if (url.includes('twitter') || url.includes('x.com')) foundPlatforms.add('twitter');
      if (url.includes('tiktok')) foundPlatforms.add('tiktok');
      if (url.includes('youtube')) foundPlatforms.add('youtube');
    }
  });

  const needsReviewCount = socialLeads.filter(l => l.status === 'pending' || l.status === 'suggested').length;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          <Share2 className="h-5 w-5 text-primary" />
          Social Media
          {socialLeads.length > 0 && (
            <Badge variant="secondary">{socialLeads.length}</Badge>
          )}
          {needsReviewCount > 0 && (
            <Badge variant="destructive" className="bg-amber-500">{needsReviewCount} review</Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Search Button */}
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            size="sm"
            className="flex-1"
            onClick={() => onSearch("Social Media", "osint-social-search")}
            disabled={searchLoading !== null}
          >
            {searchLoading === "osint-social-search" ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Share2 className="h-4 w-4 mr-2" />
            )}
            Search Social
          </Button>
          <Button 
            variant="ghost" 
            size="sm"
            onClick={onAddManual}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add
          </Button>
        </div>

        {/* Platform Checklist */}
        <div className="space-y-1.5 pt-2 border-t">
          <p className="text-xs text-muted-foreground font-medium mb-2">Platforms:</p>
          <div className="grid grid-cols-2 gap-1">
            {PLATFORM_CHECKLIST.map((item) => {
              const found = foundPlatforms.has(item.key);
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

        {/* Show found profiles */}
        {socialLeads.length > 0 && (
          <div className="pt-3 border-t space-y-2 max-h-60 overflow-y-auto">
            <p className="text-xs text-muted-foreground font-medium">Found:</p>
            {socialLeads.map((lead) => (
              <IntelligenceEntryCard
                key={lead.id}
                entry={{
                  id: lead.id,
                  lead_type: 'social_profile',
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
      </CardContent>
    </Card>
  );
}
