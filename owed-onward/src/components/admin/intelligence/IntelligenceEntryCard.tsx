import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { 
  Building2, MapPin, Landmark, User, Home, Briefcase, Heart, Users, Scale, Car,
  CheckCircle2, AlertCircle, Clock, MoreVertical, Trash2, Edit2, Star, History, 
  ArrowUpCircle, ExternalLink, XCircle, Sparkles, AlertTriangle
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { format } from "date-fns";

interface IntelligenceEntryCardProps {
  entry: {
    id: string;
    lead_type: string;
    data: any;
    source: string;
    confidence_score: number;
    status: string;
    first_seen?: string | null;
    last_seen?: string | null;
    created_at: string;
    reviewed_by?: string | null;
    reviewed_at?: string | null;
    verification_method?: string | null;
    review_notes?: string | null;
    rejection_reason?: string | null;
  };
  isCurrent?: boolean;
  onEdit?: (entry: any) => void;
  onDelete?: (id: string) => void;
  onVerify?: (entry: any) => void;
  onReject?: (entry: any) => void;
  onSetCurrent?: (id: string) => void;
  onPromoteToAsset?: (entry: any) => void;
  onRevertToPending?: (id: string) => void;
}

const leadTypeConfig: Record<string, { icon: any; label: string; color: string }> = {
  employment: { icon: Building2, label: "Employment", color: "text-blue-500" },
  address: { icon: MapPin, label: "Address", color: "text-green-500" },
  bank: { icon: Landmark, label: "Bank", color: "text-purple-500" },
  banking: { icon: Landmark, label: "Banking", color: "text-purple-500" },
  social_profile: { icon: User, label: "Social", color: "text-pink-500" },
  living_situation: { icon: Home, label: "Living", color: "text-amber-500" },
  employment_status: { icon: Briefcase, label: "Status", color: "text-cyan-500" },
  family: { icon: Heart, label: "Family", color: "text-rose-500" },
  vehicle: { icon: Car, label: "Vehicle", color: "text-indigo-500" },
  legal_history: { icon: Scale, label: "Legal", color: "text-red-500" },
  relative: { icon: Users, label: "Relative", color: "text-orange-500" },
  associate: { icon: Users, label: "Associate", color: "text-teal-500" },
  property: { icon: Home, label: "Property", color: "text-emerald-500" },
  phone: { icon: User, label: "Phone", color: "text-sky-500" },
  email: { icon: User, label: "Email", color: "text-violet-500" },
  civil_record: { icon: Scale, label: "Civil Case", color: "text-red-400" },
  criminal_record: { icon: Scale, label: "Criminal", color: "text-red-600" },
  bankruptcy: { icon: Scale, label: "Bankruptcy", color: "text-red-500" },
  marriage: { icon: Heart, label: "Marriage/Divorce", color: "text-rose-400" },
  death: { icon: User, label: "Death Record", color: "text-gray-500" },
  license: { icon: Briefcase, label: "License", color: "text-cyan-400" },
  business: { icon: Building2, label: "Business", color: "text-blue-400" },
  social_media: { icon: User, label: "Social Media", color: "text-pink-400" },
};

const sourceLabels: Record<string, string> = {
  manual_tlo: "TLO",
  manual_work_number: "Work Number",
  manual_accurint: "Accurint",
  manual_thomas: "LexisNexis",
  manual_tracers: "Tracers",
  tracers: "Tracers",
  tracers_api: "Tracers API",
  osint_serp: "OSINT",
  osint_address: "OSINT Address",
  osint_employment: "OSINT Employment",
  osint_social: "OSINT Social",
  osint_property: "OSINT Property",
  osint_google: "OSINT Google",
  osint_legal: "OSINT Legal",
  osint_vehicle: "OSINT Vehicle",
  osint_bank: "OSINT Bank",
  osint_relationships: "OSINT Relationships",
  google_pse: "Google PSE",
  client_submitted: "Client",
  case_data: "Case Data",
  ai_analysis: "AI Analysis",
  sec_edgar: "SEC EDGAR",
  propublica: "ProPublica",
  sos_scraper: "State SOS",
  county_assessor: "County Assessor",
};

const statusConfig: Record<string, { 
  icon: any; 
  label: string; 
  variant: "default" | "secondary" | "destructive" | "outline";
  bgClass: string;
  borderClass: string;
}> = {
  verified: { 
    icon: CheckCircle2, 
    label: "Verified", 
    variant: "default",
    bgClass: "bg-green-500/10",
    borderClass: "border-green-500/50"
  },
  pending: { 
    icon: Clock, 
    label: "Needs Review", 
    variant: "secondary",
    bgClass: "bg-amber-500/10",
    borderClass: "border-amber-500/50"
  },
  suggested: { 
    icon: Sparkles, 
    label: "AI Suggested", 
    variant: "outline",
    bgClass: "bg-blue-500/10",
    borderClass: "border-blue-500/50"
  },
  conflicted: { 
    icon: AlertTriangle, 
    label: "Conflicted", 
    variant: "destructive",
    bgClass: "bg-red-500/10",
    borderClass: "border-red-500/50"
  },
  rejected: { 
    icon: XCircle, 
    label: "Rejected", 
    variant: "destructive",
    bgClass: "bg-muted/50",
    borderClass: "border-muted"
  },
  duplicate: { 
    icon: AlertCircle, 
    label: "Duplicate", 
    variant: "outline",
    bgClass: "bg-muted/30",
    borderClass: "border-muted"
  },
};

export function IntelligenceEntryCard({ 
  entry, 
  isCurrent = false,
  onEdit, 
  onDelete, 
  onVerify,
  onReject,
  onSetCurrent,
  onPromoteToAsset,
  onRevertToPending
}: IntelligenceEntryCardProps) {
  const config = leadTypeConfig[entry.lead_type] || { icon: User, label: entry.lead_type, color: "text-muted-foreground" };
  const Icon = config.icon;
  const statusInfo = statusConfig[entry.status] || statusConfig.pending;
  const StatusIcon = statusInfo.icon;

  // Check if this is marked as current info in the data
  const isCurrentInfo = entry.data?.is_current !== false;
  const isRejected = entry.status === "rejected";
  const needsReview = entry.status === "pending" || entry.status === "suggested";

  // Extract display value based on lead type
  const getDisplayValue = () => {
    const data = entry.data || {};
    switch (entry.lead_type) {
      case "employment":
        return {
          primary: data.employer_name || "Unknown Employer",
          secondary: data.job_title || data.address || null,
        };
      case "address":
        return {
          primary: data.full_address || data.address || `${data.city || ''}, ${data.state || ''} ${data.zip_code || data.zip || ''}`.trim() || "Unknown Address",
          secondary: data.county ? `${data.county} County` : (data.address_type ? `Type: ${data.address_type}` : null),
        };
      case "phone":
        return {
          primary: data.phone_number || "Unknown Phone",
          secondary: data.phone_type ? `${data.phone_type}${data.carrier ? ` (${data.carrier})` : ''}` : null,
        };
      case "email":
        return {
          primary: data.email || "Unknown Email",
          secondary: data.is_current ? "Current" : (data.first_seen ? `First seen: ${data.first_seen}` : null),
        };
      case "bank":
      case "banking":
        return {
          primary: data.bank_name || "Unknown Bank",
          secondary: data.account_type ? `${data.account_type} account${data.account_last4 ? ` ****${data.account_last4}` : ''}` : (data.clue_type ? `Clue: ${data.clue_type}` : null),
        };
      case "vehicle":
        return {
          primary: data.make && data.model ? `${data.year || ''} ${data.make} ${data.model}`.trim() : "Vehicle",
          secondary: data.vin ? `VIN: ${data.vin}` : (data.plate || data.license_plate ? `Plate: ${data.plate || data.license_plate}` : null),
        };
      case "property":
        return {
          primary: data.address || "Property",
          secondary: data.property_type ? `${data.property_type}${data.assessed_value ? ` - $${data.assessed_value.toLocaleString()}` : ''}` : null,
        };
      case "social_profile":
      case "social_media":
        return {
          primary: data.platform ? `${data.platform}` : "Social Media",
          secondary: data.username ? `@${data.username}` : (data.profile_url ? data.profile_url : null),
        };
      case "legal_history":
      case "civil_record":
        return {
          primary: data.case_type || "Civil Case",
          secondary: data.case_number ? `Case #${data.case_number}` : null,
        };
      case "criminal_record":
        return {
          primary: data.offense || "Criminal Record",
          secondary: data.case_number ? `Case #${data.case_number}` : (data.disposition || null),
        };
      case "bankruptcy":
        return {
          primary: `Bankruptcy${data.chapter ? ` Ch. ${data.chapter}` : ''}`,
          secondary: data.case_number ? `Case #${data.case_number}` : (data.filing_date ? `Filed: ${data.filing_date}` : null),
        };
      case "marriage":
        return {
          primary: data.spouse_name ? `Marriage: ${data.spouse_name}` : "Marriage/Divorce Record",
          secondary: data.event_date || data.event_type || null,
        };
      case "death":
        return {
          primary: "Death Record",
          secondary: data.death_date || null,
        };
      case "license":
        return {
          primary: data.license_type || "Professional License",
          secondary: data.license_number ? `#${data.license_number}` : (data.profession || null),
        };
      case "business":
        return {
          primary: data.business_name || "Business Entity",
          secondary: data.role || data.title || data.business_type || null,
        };
      case "living_situation":
        return {
          primary: data.situation_type?.replace(/_/g, ' ') || "Living Situation",
          secondary: data.address || data.details || null,
        };
      case "family":
      case "relative":
      case "associate":
        return {
          primary: data.name || "Contact",
          secondary: data.relationship ? `${data.relationship}${data.address ? ` - ${data.address}` : ''}` : (data.address || null),
        };
      default:
        return {
          primary: data.name || data.value || Object.values(data).find(v => typeof v === 'string' && v.length > 0) || entry.lead_type,
          secondary: null,
        };
    }
  };

  const { primary, secondary } = getDisplayValue();
  
  // Extract source URL if available
  const sourceUrl = entry.data?.source_url || null;

  return (
    <Card className={`p-3 transition-all ${statusInfo.bgClass} ${statusInfo.borderClass} ${isRejected ? 'opacity-60' : ''}`}>
      <div className="flex items-start gap-3">
        <div className={`p-2 rounded-md bg-background/50 ${config.color}`}>
          <Icon className="h-4 w-4" />
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className={`font-medium text-sm truncate ${isRejected ? 'line-through text-muted-foreground' : ''}`}>
              {primary}
            </p>
            {isCurrent && (
              <Badge variant="outline" className="text-xs bg-primary/10 text-primary border-primary/30">
                <Star className="h-3 w-3 mr-1" /> Current
              </Badge>
            )}
            {!isCurrentInfo && !isRejected && (
              <Badge variant="outline" className="text-xs bg-muted text-muted-foreground">
                <History className="h-3 w-3 mr-1" /> Past
              </Badge>
            )}
          </div>
          {secondary && (
            <p className={`text-xs truncate ${isRejected ? 'line-through text-muted-foreground' : 'text-muted-foreground'}`}>
              {secondary}
            </p>
          )}
          
          {/* AI Analysis or Review Notes */}
          {(entry.data?.ai_analysis || entry.data?.reasoning) && (
            <p className="text-xs text-muted-foreground mt-1 italic line-clamp-2">
              {entry.data?.ai_analysis || entry.data?.reasoning}
            </p>
          )}
          
          {/* Rejection reason display */}
          {isRejected && entry.rejection_reason && (
            <p className="text-xs text-destructive mt-1">
              Rejected: {entry.rejection_reason.replace(/_/g, ' ')}
            </p>
          )}
          
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <Badge variant={statusInfo.variant} className="text-xs">
              <StatusIcon className="h-3 w-3 mr-1" />
              {statusInfo.label}
            </Badge>
            <Badge variant="outline" className="text-xs">
              {Math.round(entry.confidence_score * 100)}%
            </Badge>
            <span className="text-xs text-muted-foreground">
              {sourceLabels[entry.source] || entry.source}
            </span>
            {sourceUrl && (
              <a 
                href={sourceUrl} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-xs text-primary hover:underline flex items-center gap-1"
                onClick={(e) => e.stopPropagation()}
              >
                Source <ExternalLink className="h-3 w-3" />
              </a>
            )}
            <span className="text-xs text-muted-foreground">
              {format(new Date(entry.created_at), "MMM d, yyyy")}
            </span>
          </div>

          {/* Prominent Verify/Reject buttons for pending items */}
          {needsReview && (
            <div className="flex items-center gap-2 mt-3 pt-2 border-t border-border/50">
              {onVerify && (
                <Button 
                  size="sm" 
                  variant="outline"
                  className="h-7 text-xs bg-green-500/10 hover:bg-green-500/20 text-green-700 dark:text-green-400 border-green-500/30"
                  onClick={() => onVerify(entry)}
                >
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  Verify
                </Button>
              )}
              {onReject && (
                <Button 
                  size="sm" 
                  variant="outline"
                  className="h-7 text-xs bg-red-500/10 hover:bg-red-500/20 text-red-700 dark:text-red-400 border-red-500/30"
                  onClick={() => onReject(entry)}
                >
                  <XCircle className="h-3 w-3 mr-1" />
                  Reject
                </Button>
              )}
            </div>
          )}
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="bg-popover">
            {onPromoteToAsset && entry.status === "verified" && (
              <DropdownMenuItem onClick={() => onPromoteToAsset(entry)} className="text-green-600">
                <ArrowUpCircle className="h-4 w-4 mr-2" /> Promote to Asset
              </DropdownMenuItem>
            )}
            {onSetCurrent && !isCurrent && entry.status === "verified" && (
              <DropdownMenuItem onClick={() => onSetCurrent(entry.id)}>
                <Star className="h-4 w-4 mr-2" /> Set as Current
              </DropdownMenuItem>
            )}
            {onVerify && entry.status !== "verified" && entry.status !== "rejected" && (
              <DropdownMenuItem onClick={() => onVerify(entry)}>
                <CheckCircle2 className="h-4 w-4 mr-2" /> Verify
              </DropdownMenuItem>
            )}
            {onReject && entry.status !== "rejected" && (
              <DropdownMenuItem onClick={() => onReject(entry)} className="text-destructive">
                <XCircle className="h-4 w-4 mr-2" /> Reject
              </DropdownMenuItem>
            )}
            {/* Revert to Pending - for verified or rejected items */}
            {onRevertToPending && (entry.status === "verified" || entry.status === "rejected") && (
              <DropdownMenuItem onClick={() => onRevertToPending(entry.id)} className="text-amber-600">
                <Clock className="h-4 w-4 mr-2" /> Revert to Pending
              </DropdownMenuItem>
            )}
            {onEdit && (
              <DropdownMenuItem onClick={() => onEdit(entry)}>
                <Edit2 className="h-4 w-4 mr-2" /> Edit
              </DropdownMenuItem>
            )}
            {onDelete && (
              <DropdownMenuItem onClick={() => onDelete(entry.id)} className="text-destructive">
                <Trash2 className="h-4 w-4 mr-2" /> Delete
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </Card>
  );
}