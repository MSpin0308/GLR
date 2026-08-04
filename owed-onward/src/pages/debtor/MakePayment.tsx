import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ArrowLeft, Shield } from "lucide-react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

interface BalanceData {
  principal: number;
  interest: number;
  recoverable_costs: number;
  nonrecoverable_costs: number;
  total: number;
  explanation: Array<{ description: string; amount: number; calculation: string }>;
}

export default function MakePayment() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [caseId, setCaseId] = useState<string | null>(null);
  const [balance, setBalance] = useState<BalanceData | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"debtor_card" | "ach">("debtor_card");

  useEffect(() => {
    fetchCaseAndBalance();
  }, []);

  const fetchCaseAndBalance = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Get user's case
      const { data: cases, error: caseError } = await supabase
        .from("cases")
        .select("id, case_number")
        .eq("debtor_id", user.id)
        .limit(1);

      if (caseError) throw caseError;

      if (!cases || cases.length === 0) {
        toast.error("No case found. Please verify your case first.");
        navigate("/debtor/verify");
        return;
      }

      const userCase = cases[0];
      setCaseId(userCase.id);

      // Fetch current balance
      const { data: balanceData, error: balanceError } = await supabase.functions.invoke(
        `calculate-interest/${userCase.id}`,
        {
          method: "GET",
        }
      );

      if (balanceError) throw balanceError;
      setBalance(balanceData);
    } catch (error: any) {
      console.error("Error fetching balance:", error);
      toast.error("Failed to load balance information");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!caseId) return;

    setProcessing(true);

    try {
      const amount = parseFloat(paymentAmount);
      if (isNaN(amount) || amount <= 0) {
        throw new Error("Please enter a valid payment amount");
      }

      // Process payment via edge function
      const { data, error } = await supabase.functions.invoke("process-payment", {
        body: {
          case_id: caseId,
          amount,
          fees: 0, // No fees for MVP
          source: paymentMethod,
          external_tx_id: `STUB-${Date.now()}`,
        },
      });

      if (error) throw error;

      toast.success("Payment processed successfully!");
      navigate("/debtor");
    } catch (error: any) {
      console.error("Error processing payment:", error);
      toast.error(error.message || "Failed to process payment");
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="text-center py-16 text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-2xl">
      <Button variant="ghost" onClick={() => navigate("/debtor")} className="mb-4">
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Dashboard
      </Button>

      <div className="grid gap-6">
        {/* Current Balance */}
        <Card>
          <CardHeader>
            <CardTitle>Current Balance</CardTitle>
            <CardDescription>As of today</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Principal:</span>
                <span className="font-semibold">${balance?.principal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Interest:</span>
                <span className="font-semibold">${balance?.interest.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Costs:</span>
                <span className="font-semibold">${balance?.recoverable_costs.toFixed(2)}</span>
              </div>
              <div className="border-t pt-2 flex justify-between text-lg">
                <span className="font-bold">Total Balance:</span>
                <span className="font-bold text-primary">${balance?.total.toFixed(2)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Payment Form */}
        <Card>
          <CardHeader>
            <CardTitle>Make a Payment</CardTitle>
            <CardDescription>
              Payments are applied in order: costs → interest → principal
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmitPayment} className="space-y-4">
              <div>
                <Label htmlFor="amount">Payment Amount ($)</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  placeholder="0.00"
                  required
                />
              </div>

              <div>
                <Label>Payment Method</Label>
                <RadioGroup value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as any)}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="debtor_card" id="card" />
                    <Label htmlFor="card">Credit/Debit Card</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="ach" id="ach" />
                    <Label htmlFor="ach">ACH Bank Transfer</Label>
                  </div>
                </RadioGroup>
                <p className="text-xs text-muted-foreground mt-2">
                  Note: Payment processor integration will be added in Phase 7
                </p>
              </div>

              {paymentAmount && parseFloat(paymentAmount) > 0 && balance && (
                <div className="bg-muted p-4 rounded-lg space-y-2">
                  <p className="text-sm font-semibold">Payment Allocation Preview:</p>
                  <div className="text-xs space-y-1">
                    {parseFloat(paymentAmount) <= balance.recoverable_costs ? (
                      <p>• ${paymentAmount} → Costs</p>
                    ) : (
                      <>
                        <p>• ${balance.recoverable_costs.toFixed(2)} → Costs</p>
                        {parseFloat(paymentAmount) - balance.recoverable_costs <= balance.interest ? (
                          <p>
                            • ${(parseFloat(paymentAmount) - balance.recoverable_costs).toFixed(2)} →
                            Interest
                          </p>
                        ) : (
                          <>
                            <p>• ${balance.interest.toFixed(2)} → Interest</p>
                            <p>
                              • $
                              {(
                                parseFloat(paymentAmount) -
                                balance.recoverable_costs -
                                balance.interest
                              ).toFixed(2)}{" "}
                              → Principal
                            </p>
                          </>
                        )}
                      </>
                    )}
                  </div>
                  </div>
                )}
              
              {/* Payment Terms Notice */}
              <Alert>
                <Shield className="h-4 w-4" />
                <AlertDescription className="text-sm">
                  By making this payment, you acknowledge you have reviewed our{" "}
                  <a href="/legal/terms-of-service" className="underline hover:text-primary" target="_blank" rel="noopener noreferrer">
                    Payment Terms
                  </a>
                  . Payments are processed securely and are non-refundable unless legally required.
                </AlertDescription>
              </Alert>

              <Button type="submit" className="w-full" disabled={processing}>
                {processing ? "Processing..." : "Submit Payment"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
