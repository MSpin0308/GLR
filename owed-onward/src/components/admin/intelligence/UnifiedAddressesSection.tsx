import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapPin, CheckCircle2, XCircle, Clock, Loader2, Plus, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface UnifiedAddressesSectionProps {
  leads: any[];
  onRefresh: () => void;
  onSearch: (searchType: string, functionName: string) => Promise<void>;
  onAddManual: () => void;
  onVerify?: (lead: any) => void;
  onReject?: (lead: any) => void;
  searchLoading: string | null;
}

export function UnifiedAddressesSection({ 
  leads, 
  onRefresh, 
  onSearch,
  onAddManual,
  onVerify,
  onReject,
  searchLoading 
}: UnifiedAddressesSectionProps) {
  const addressLeads = leads?.filter(l => l.lead_type === "address") || [];
  const needsReviewCount = addressLeads.filter(l => l.status === 'pending' || l.status === 'suggested').length;

  const handleValidate = async (leadId: string, address: any) => {
    try {
      toast.info("Validating address with USPS...");
      
      const { data, error } = await supabase.functions.invoke('validate-address', {
        body: {
          lead_id: leadId,
          address: address.address,
          city: address.city,
          state: address.state,
          zip: address.zip,
        }
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      if (data.is_valid && !data.is_vacant) {
        toast.success("✓ Address validated successfully");
      } else if (data.is_vacant) {
        toast.warning("⚠️ Address appears vacant or undeliverable");
      } else {
        toast.error("✗ Address could not be validated");
      }

      onRefresh();
    } catch (err: any) {
      toast.error(err.message || "Address validation failed");
    }
  };

  const getValidationBadge = (lead: any) => {
    const status = lead.data?.validation_status;
    if (status === "valid") return <Badge variant="default" className="text-xs">✓ Validated</Badge>;
    if (status === "vacant") return <Badge variant="destructive" className="text-xs">Vacant</Badge>;
    if (status === "invalid") return <Badge variant="secondary" className="text-xs">Invalid</Badge>;
    return null;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'verified':
        return <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0" />;
      case 'rejected':
        return <XCircle className="h-4 w-4 text-red-600 flex-shrink-0" />;
      case 'suggested':
        return <Sparkles className="h-4 w-4 text-blue-500 flex-shrink-0" />;
      default:
        return <Clock className="h-4 w-4 text-amber-500 flex-shrink-0" />;
    }
  };

  const getStatusBgClass = (status: string) => {
    switch (status) {
      case 'verified': return 'bg-green-500/10 border-green-500/30';
      case 'rejected': return 'bg-muted/30 opacity-60';
      case 'suggested': return 'bg-blue-500/10 border-blue-500/30';
      default: return 'bg-amber-500/10 border-amber-500/30';
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          <MapPin className="h-5 w-5 text-primary" />
          Known Addresses
          {addressLeads.length > 0 && (
            <Badge variant="secondary">{addressLeads.length}</Badge>
          )}
          {needsReviewCount > 0 && (
            <Badge variant="destructive" className="bg-amber-500 hover:bg-amber-600">
              {needsReviewCount} to review
            </Badge>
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
            onClick={() => onSearch("Address", "osint-address-search")}
            disabled={searchLoading !== null}
          >
            {searchLoading === "osint-address-search" ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <MapPin className="h-4 w-4 mr-2" />
            )}
            Search Addresses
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

        {/* Address List */}
        {addressLeads.length === 0 ? (
          <div className="text-center py-4 text-muted-foreground text-sm">
            No addresses found yet. Run address searches to discover locations.
          </div>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {addressLeads.map((lead) => {
              const addr = lead.data?.address || lead.data?.validated_address;
              const isCurrent = lead.data?.is_current;
              const rentOwn = lead.data?.rent_or_own;
              const needsReview = lead.status === 'pending' || lead.status === 'suggested';
              const isRejected = lead.status === 'rejected';
              
              return (
                <div 
                  key={lead.id} 
                  className={`p-2.5 rounded-lg border space-y-1.5 ${getStatusBgClass(lead.status)}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <div className={`font-medium text-sm flex items-center gap-2 ${isRejected ? 'line-through text-muted-foreground' : ''}`}>
                        {typeof addr === 'string' ? addr : `${addr?.address}, ${addr?.city}, ${addr?.state} ${addr?.zip}`}
                        {isCurrent && <Badge variant="default" className="text-xs">Current</Badge>}
                        {lead.status === 'suggested' && (
                          <Badge variant="outline" className="text-xs bg-blue-500/10 text-blue-600 border-blue-500/30">
                            AI Suggested
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {lead.source}
                        {lead.data?.address_type && ` • ${lead.data.address_type}`}
                        {rentOwn && ` • ${rentOwn === 'own' ? 'Owner' : 'Renter'}`}
                      </div>
                    </div>
                    {getStatusIcon(lead.status)}
                  </div>
                  
                  {/* Rejection reason */}
                  {isRejected && lead.rejection_reason && (
                    <div className="text-xs text-destructive">
                      Rejected: {lead.rejection_reason.replace(/_/g, ' ')}
                    </div>
                  )}
                  
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline" className="text-xs">
                      {Math.round((lead.confidence_score || 0) * 100)}%
                    </Badge>
                    {getValidationBadge(lead)}
                    {!lead.data?.validation_status && lead.status !== 'verified' && lead.status !== 'rejected' && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 text-xs"
                        onClick={() => handleValidate(lead.id, typeof addr === 'string' 
                          ? { address: addr, city: '', state: '', zip: '' }
                          : addr
                        )}
                      >
                        Validate
                      </Button>
                    )}
                    
                    {/* Verify/Reject buttons for pending items */}
                    {needsReview && (onVerify || onReject) && (
                      <>
                        {onVerify && (
                          <Button 
                            size="sm" 
                            variant="outline"
                            className="h-6 text-xs bg-green-500/10 hover:bg-green-500/20 text-green-700 dark:text-green-400 border-green-500/30"
                            onClick={() => onVerify(lead)}
                          >
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            Verify
                          </Button>
                        )}
                        {onReject && (
                          <Button 
                            size="sm" 
                            variant="outline"
                            className="h-6 text-xs bg-red-500/10 hover:bg-red-500/20 text-red-700 dark:text-red-400 border-red-500/30"
                            onClick={() => onReject(lead)}
                          >
                            <XCircle className="h-3 w-3 mr-1" />
                            Reject
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
