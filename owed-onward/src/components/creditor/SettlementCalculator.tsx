import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Calculator, DollarSign } from "lucide-react";
import { format, addDays } from "date-fns";

interface SettlementCalculatorProps {
  caseId: string;
  currentBalance: {
    principal: number;
    interest: number;
    costs: number;
    total: number;
  };
  onOfferCreated?: () => void;
}

export function SettlementCalculator({ caseId, currentBalance, onOfferCreated }: SettlementCalculatorProps) {
  const [loading, setLoading] = useState(false);
  const [customPercentage, setCustomPercentage] = useState(75);
  const [notes, setNotes] = useState("");
  
  // Settlement formula: 75% of balance + all costs
  const calculatedSettlement = (currentBalance.principal + currentBalance.interest) * (customPercentage / 100) + currentBalance.costs;
  const savings = currentBalance.total - calculatedSettlement;
  const savingsPercent = ((savings / currentBalance.total) * 100).toFixed(1);

  const handleCreateOffer = async () => {
    if (calculatedSettlement <= 0) {
      toast.error("Invalid settlement amount");
      return;
    }

    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const expiresAt = addDays(new Date(), 14);

      // Create settlement offer
      const { error: offerError } = await supabase
        .from('settlement_offers')
        .insert({
          case_id: caseId,
          offer_amount: Math.round(calculatedSettlement * 100) / 100,
          original_balance: currentBalance.total,
          percentage_of_balance: customPercentage,
          expires_at: expiresAt.toISOString(),
          status: 'pending',
          notes: notes || `Settlement offer: ${customPercentage}% of balance + all costs`,
          created_by: user?.id
        });

      if (offerError) throw offerError;

      // Log activity
      await supabase.from('case_activities').insert({
        case_id: caseId,
        activity_type: 'settlement_offer_created',
        description: `Settlement offer created: $${calculatedSettlement.toFixed(2)} (${customPercentage}% + costs). Expires ${format(expiresAt, 'MMM dd, yyyy')}.`,
        performed_by: user?.id
      });

      toast.success(`Settlement offer created: $${calculatedSettlement.toFixed(2)}`);
      setNotes("");
      onOfferCreated?.();
    } catch (error: any) {
      console.error('Error creating settlement offer:', error);
      toast.error(error.message || "Failed to create settlement offer");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calculator className="h-5 w-5" />
          Settlement Calculator
        </CardTitle>
        <CardDescription>
          Calculate settlement offers based on current balance (default: 75% + costs, 14-day expiration)
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
          <div>
            <p className="text-sm text-muted-foreground">Current Balance</p>
            <p className="text-2xl font-bold">${currentBalance.total.toFixed(2)}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Total Costs</p>
            <p className="text-xl font-semibold">${currentBalance.costs.toFixed(2)}</p>
          </div>
        </div>

        <div>
          <Label htmlFor="percentage">Settlement Percentage (of balance)</Label>
          <div className="flex gap-2 items-center">
            <Input
              id="percentage"
              type="number"
              min="0"
              max="100"
              step="5"
              value={customPercentage}
              onChange={(e) => setCustomPercentage(parseFloat(e.target.value) || 0)}
              className="w-24"
            />
            <span className="text-sm text-muted-foreground">%</span>
            <div className="flex gap-2 ml-auto">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCustomPercentage(50)}
              >
                50%
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCustomPercentage(75)}
              >
                75%
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCustomPercentage(90)}
              >
                90%
              </Button>
            </div>
          </div>
        </div>

        <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg space-y-2">
          <div className="flex justify-between items-baseline">
            <span className="text-sm">Balance × {customPercentage}%:</span>
            <span className="font-mono">${((currentBalance.principal + currentBalance.interest) * (customPercentage / 100)).toFixed(2)}</span>
          </div>
          <div className="flex justify-between items-baseline">
            <span className="text-sm">+ All Costs:</span>
            <span className="font-mono">${currentBalance.costs.toFixed(2)}</span>
          </div>
          <div className="flex justify-between items-baseline pt-2 border-t border-primary/20">
            <span className="font-semibold">Settlement Offer:</span>
            <span className="text-2xl font-bold text-primary">${calculatedSettlement.toFixed(2)}</span>
          </div>
          <div className="flex justify-between items-baseline text-sm text-muted-foreground">
            <span>Debtor Saves:</span>
            <span>${savings.toFixed(2)} ({savingsPercent}%)</span>
          </div>
        </div>

        <div>
          <Label htmlFor="notes">Offer Notes (Optional)</Label>
          <Textarea
            id="notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add any special terms or conditions..."
            rows={3}
          />
        </div>

        <div className="flex items-center gap-2 p-3 bg-muted/30 rounded text-sm">
          <DollarSign className="h-4 w-4 text-muted-foreground" />
          <span className="text-muted-foreground">
            Offer expires in <strong>14 days</strong> from creation
          </span>
        </div>

        <Button 
          onClick={handleCreateOffer} 
          disabled={loading || calculatedSettlement <= 0}
          className="w-full"
        >
          {loading ? "Creating Offer..." : `Create Settlement Offer: $${calculatedSettlement.toFixed(2)}`}
        </Button>
      </CardContent>
    </Card>
  );
}
