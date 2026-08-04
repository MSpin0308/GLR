import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapPin, CheckCircle2, XCircle, Clock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface AddressesSectionProps {
  leads: any[];
  onRefresh: () => void;
}

export function AddressesSection({ leads, onRefresh }: AddressesSectionProps) {
  const addressLeads = leads?.filter(l => l.lead_type === "address") || [];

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

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPin className="h-5 w-5" />
          Known Addresses ({addressLeads.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        {addressLeads.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground">
            No addresses found yet. Run address searches to discover locations.
          </div>
        ) : (
          <div className="space-y-3">
            {addressLeads.map((lead) => {
              const addr = lead.data?.address || lead.data?.validated_address;
              const isCurrent = lead.data?.is_current;
              const rentOwn = lead.data?.rent_or_own;
              
              return (
                <div key={lead.id} className="p-3 bg-muted/30 rounded-lg space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <div className="font-medium flex items-center gap-2">
                        {typeof addr === 'string' ? addr : `${addr?.address}, ${addr?.city}, ${addr?.state} ${addr?.zip}`}
                        {isCurrent && <Badge variant="default" className="text-xs">Current</Badge>}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        Source: {lead.source}
                        {lead.data?.address_type && ` • Type: ${lead.data.address_type}`}
                        {rentOwn && ` • ${rentOwn === 'own' ? 'Owner' : 'Renter'}`}
                      </div>
                    </div>
                    {lead.status === 'verified' ? (
                      <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0" />
                    ) : lead.status === 'rejected' ? (
                      <XCircle className="h-5 w-5 text-red-600 flex-shrink-0" />
                    ) : (
                      <Clock className="h-5 w-5 text-yellow-600 flex-shrink-0" />
                    )}
                  </div>
                  
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline" className="text-xs">
                      Confidence: {Math.round((lead.confidence_score || 0) * 100)}%
                    </Badge>
                    {getValidationBadge(lead)}
                    {lead.created_at && (
                      <span className="text-xs text-muted-foreground">
                        Found: {new Date(lead.created_at).toLocaleDateString()}
                      </span>
                    )}
                  </div>

                  {!lead.data?.validation_status && lead.status !== 'verified' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleValidate(lead.id, typeof addr === 'string' 
                        ? { address: addr, city: '', state: '', zip: '' }
                        : addr
                      )}
                    >
                      Validate with USPS
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
