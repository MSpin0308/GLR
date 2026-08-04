import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Calculator as CalcIcon, TrendingUp } from "lucide-react";
import { useTracking } from "@/hooks/useTracking";
import { Navigation } from "@/components/Navigation";
import Footer from "@/components/Footer";

interface CalculationResult {
  principal: number;
  annual_interest_rate: number;
  days_since_judgment: number;
  accrued_interest: number;
  total_balance: number;
  projections: Array<{
    days_from_now: number;
    date: string;
    total_days_since_judgment: number;
    accrued_interest: number;
    total_balance: number;
  }>;
  explanation: Array<any>;
}

export default function Calculator() {
  useTracking("calculator", "general");
  const navigate = useNavigate();
  const [principal, setPrincipal] = useState("");
  const [judgmentDate, setJudgmentDate] = useState("");
  const [state, setState] = useState("MI");
  const [result, setResult] = useState<CalculationResult | null>(null);
  const [calculating, setCalculating] = useState(false);

  const calculateInterest = async () => {
    const p = parseFloat(principal);
    
    if (isNaN(p) || !judgmentDate) {
      toast.error("Please enter valid judgment amount and date");
      return;
    }

    setCalculating(true);
    try {
      const { data, error } = await supabase.functions.invoke('public-calculator', {
        body: {
          principal: p,
          judgment_date: judgmentDate,
          jurisdiction: state,
          as_of: new Date().toISOString().split('T')[0],
        },
      });

      if (error) throw error;

      if (!data.success) {
        throw new Error(data.error || 'Calculation failed');
      }

      setResult(data);
      toast.success('Interest calculated successfully');
    } catch (error: any) {
      console.error('Calculation error:', error);
      toast.error(error.message || 'Failed to calculate interest');
    } finally {
      setCalculating(false);
    }
  };

  return (
    <>
      <Navigation />
      <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
        <div className="container mx-auto px-4 py-12">

      <Card>
        <CardHeader className="text-center">
          <CalcIcon className="h-12 w-12 mx-auto mb-4 text-primary" />
          <CardTitle>Judgment Interest Calculator</CardTitle>
          <CardDescription>
            Calculate estimated interest accrued on your judgment
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div>
              <Label htmlFor="principal">Judgment Amount ($)</Label>
              <Input
                id="principal"
                type="number"
                step="0.01"
                value={principal}
                onChange={(e) => setPrincipal(e.target.value)}
                placeholder="10000.00"
              />
            </div>
            <div>
              <Label htmlFor="judgment_date">Judgment Date</Label>
              <Input
                id="judgment_date"
                type="date"
                value={judgmentDate}
                onChange={(e) => setJudgmentDate(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="state">Judgment State</Label>
              <Select value={state} onValueChange={setState}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MI">Michigan (4.016% - 4.083%)</SelectItem>
                  <SelectItem value="IN">Indiana (8.0%)</SelectItem>
                  <SelectItem value="IL">Illinois (9.0%)</SelectItem>
                  <SelectItem value="WI">Wisconsin (Variable)</SelectItem>
                  <SelectItem value="MN">Minnesota (4.0% - 10.0%)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={calculateInterest} className="w-full" disabled={calculating}>
              {calculating ? 'Calculating...' : 'Calculate Interest'}
            </Button>
          </div>

          {result && (
            <div className="space-y-4">
              <div className="bg-muted p-6 rounded-lg space-y-3">
                <h3 className="font-semibold mb-4">Current Balance</h3>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Original Judgment:</span>
                  <span className="font-semibold">${result.principal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    Accrued Interest ({result.days_since_judgment} days @ {result.annual_interest_rate}%):
                  </span>
                  <span className="font-semibold">${result.accrued_interest.toFixed(2)}</span>
                </div>
                <div className="border-t pt-3 flex justify-between text-lg">
                  <span className="font-bold">Total Balance:</span>
                  <span className="font-bold text-primary">${result.total_balance.toFixed(2)}</span>
                </div>
              </div>

              {result.projections && result.projections.length > 0 && (
                <div className="bg-muted p-6 rounded-lg space-y-3">
                  <div className="flex items-center gap-2 mb-4">
                    <TrendingUp className="w-5 h-5 text-primary" />
                    <h3 className="font-semibold">Future Projections</h3>
                  </div>
                  {result.projections.map((proj, idx) => (
                    <div key={idx} className="flex justify-between py-2 border-b last:border-0">
                      <span className="text-muted-foreground">
                        {proj.days_from_now} days from now ({new Date(proj.date).toLocaleDateString()}):
                      </span>
                      <span className="font-semibold">${proj.total_balance.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              )}

              <p className="text-xs text-muted-foreground text-center">
                * This is an estimate only. Actual interest may vary based on state rules, compounding frequency, and costs. Contact us for an accurate calculation.
              </p>
            </div>
          )}

          <div className="text-center pt-4">
            <Button onClick={() => navigate("/auth")} variant="outline" data-cta-id="cta_result_calculator_submit">
              Get Started with a Case
            </Button>
          </div>
        </CardContent>
      </Card>
        </div>
        <Footer />
      </div>
    </>
  );
}
