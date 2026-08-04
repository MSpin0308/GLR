import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Share2, CheckCircle2, Circle } from "lucide-react";
import { IntelligenceEntryCard } from "./IntelligenceEntryCard";

interface SocialMediaIntelSectionProps {
  socialLeads: any[];
}

const PLATFORM_CHECKLIST = [
  { key: "facebook", label: "Facebook Profile" },
  { key: "instagram", label: "Instagram Profile" },
  { key: "linkedin", label: "LinkedIn Profile" },
  { key: "twitter", label: "Twitter/X Profile" },
  { key: "tiktok", label: "TikTok Profile" },
  { key: "reddit", label: "Reddit Profile" },
  { key: "youtube", label: "YouTube Channel" },
  { key: "nextdoor", label: "Nextdoor Profile" },
];

export function SocialMediaIntelSection({ socialLeads }: SocialMediaIntelSectionProps) {
  // Check which platforms we found
  const foundPlatforms = new Set<string>();
  socialLeads.forEach(lead => {
    const data = lead.data || {};
    if (data.platform) foundPlatforms.add(data.platform.toLowerCase());
    if (data.url) {
      // Try to detect platform from URL
      const url = data.url.toLowerCase();
      if (url.includes('facebook')) foundPlatforms.add('facebook');
      if (url.includes('instagram')) foundPlatforms.add('instagram');
      if (url.includes('linkedin')) foundPlatforms.add('linkedin');
      if (url.includes('twitter') || url.includes('x.com')) foundPlatforms.add('twitter');
      if (url.includes('tiktok')) foundPlatforms.add('tiktok');
      if (url.includes('reddit')) foundPlatforms.add('reddit');
      if (url.includes('youtube')) foundPlatforms.add('youtube');
      if (url.includes('nextdoor')) foundPlatforms.add('nextdoor');
    }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Share2 className="h-5 w-5 text-primary" />
          Social Media Intelligence
          {socialLeads.length > 0 && (
            <Badge variant="secondary">{socialLeads.length}</Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Always show platform checklist */}
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground font-medium mb-2">Platforms to check:</p>
          {PLATFORM_CHECKLIST.map((item) => {
            const found = foundPlatforms.has(item.key);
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

        {/* Show found profiles */}
        {socialLeads.length > 0 && (
          <div className="mt-4 pt-4 border-t space-y-3">
            <p className="text-xs text-muted-foreground font-medium">Found Profiles:</p>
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
              />
            ))}
          </div>
        )}

        <div className="mt-4 p-3 bg-muted/50 rounded-lg">
          <p className="text-xs text-muted-foreground">
            <strong>What to look for:</strong> Public posts about new vehicles, property photos, employer mentions, 
            relationship status changes, lifestyle indicators (income level), locations visited, and family member tags.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
