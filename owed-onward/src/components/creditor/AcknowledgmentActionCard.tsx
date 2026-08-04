import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileSignature, ArrowRight } from "lucide-react";

interface PendingAck {
  case_id: string;
  case_number: string;
  debtor_name: string;
}

export function AcknowledgmentActionCard() {
  const navigate = useNavigate();
  const [pendingAcks, setPendingAcks] = useState<PendingAck[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPendingAcks = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        // Get cases in awaiting_notarization status for this creditor
        const { data, error } = await supabase
          .from("cases")
          .select("id, case_number, debtor_name")
          .eq("creditor_id", user.id)
          .eq("status", "awaiting_notarization");

        if (error) throw error;

        setPendingAcks(
          (data || []).map(c => ({
            case_id: c.id,
            case_number: c.case_number,
            debtor_name: c.debtor_name,
          }))
        );
      } catch (error) {
        console.error("Error fetching pending acknowledgments:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchPendingAcks();
  }, []);

  if (loading || pendingAcks.length === 0) {
    return null;
  }

  return (
    <Card className="shadow-card-lg border-orange-500/50 bg-orange-50 dark:bg-orange-900/20">
      <CardHeader>
        <div className="flex items-center gap-2">
          <FileSignature className="h-5 w-5 text-orange-600" />
          <CardTitle className="text-orange-700 dark:text-orange-400">
            Action Required: Notarize Acknowledgments
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground mb-4">
          <strong>Step 2:</strong> You have <span className="font-bold text-orange-600">{pendingAcks.length}</span> acknowledgment{pendingAcks.length > 1 ? 's' : ''} that need to be notarized.
        </p>
        <div className="space-y-3">
          {pendingAcks.slice(0, 3).map((ack) => (
            <div key={ack.case_id} className="flex items-center justify-between p-4 bg-background rounded-lg border shadow-sm">
              <div>
                <p className="font-semibold">{ack.case_number}</p>
                <p className="text-sm text-muted-foreground">{ack.debtor_name}</p>
              </div>
              <Button 
                size="sm"
                variant="outline"
                onClick={() => navigate("/creditor/acknowledgments")}
              >
                Complete
              </Button>
            </div>
          ))}
        </div>
        <Button 
          className="w-full mt-4"
          onClick={() => navigate("/creditor/acknowledgments")}
        >
          <FileSignature className="h-4 w-4 mr-2" />
          Complete Acknowledgments
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
        <p className="text-xs text-muted-foreground mt-3 text-center">
          Download, get notarized, and upload or mail back to us
        </p>
      </CardContent>
    </Card>
  );
}