import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calculator, TrendingUp, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface CalculatorWidgetProps {
  compact?: boolean;
  showFullResults?: boolean;
}

export default function CalculatorWidget({ compact = true, showFullResults = false }: CalculatorWidgetProps) {
  const [principal, setPrincipal] = useState("");
  const [judgmentDate, setJudgmentDate] = useState("");
  const [state, setState] = useState("MI");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleCalculate = async () => {
    if (!principal || !judgmentDate) {
      toast.error("Please fill in all fields");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('public-calculator', {
        body: {
          principal: parseFloat(principal),
          judgment_date: judgmentDate,
          jurisdiction: state,
        },
      });

      if (error) throw error;

      setResult(data);
    } catch (error) {
      console.error('Calculator error:', error);
      toast.error("Failed to calculate. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="shadow-lg border-primary/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calculator className="w-5 h-5 text-primary" />
          {compact ? "Quick Judgment Interest Estimate" : "Judgment Interest Calculator"}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="widget-amount">Judgment Amount</Label>
              <Input
                id="widget-amount"
                type="number"
                placeholder="$5,000"
                value={principal}
                onChange={(e) => setPrincipal(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="widget-date">Judgment Date</Label>
              <Input
                id="widget-date"
                type="date"
                value={judgmentDate}
                onChange={(e) => setJudgmentDate(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="widget-state">State</Label>
              <Select value={state} onValueChange={setState}>
                <SelectTrigger id="widget-state">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MI">Michigan</SelectItem>
                  <SelectItem value="IN">Indiana</SelectItem>
                  <SelectItem value="IL">Illinois</SelectItem>
                  <SelectItem value="WI">Wisconsin</SelectItem>
                  <SelectItem value="MN">Minnesota</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button 
            onClick={handleCalculate} 
            disabled={loading}
            className="w-full"
          >
            {loading ? "Calculating..." : "Calculate Now"}
          </Button>

          {result && (
            <div className="mt-6 p-4 bg-primary/5 rounded-lg border border-primary/20">
              <div className="flex items-start gap-3 mb-4">
                <TrendingUp className="w-6 h-6 text-primary shrink-0 mt-1" />
                <div className="flex-1">
                  <h4 className="font-bold text-lg mb-2">Your Estimated Recovery</h4>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Original Judgment:</span>
                      <span className="font-bold">${result.principal?.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Accrued Interest:</span>
                      <span className="font-bold text-primary">${result.accrued_interest?.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t">
                      <span className="font-bold">Total Owed Today:</span>
                      <span className="font-bold text-xl text-primary">${result.total_balance?.toLocaleString()}</span>
                    </div>
                  </div>

                  {!showFullResults && (
                    <div className="mt-4 flex flex-col sm:flex-row gap-2">
                      <Button variant="outline" size="sm" asChild className="flex-1">
                        <Link to="/calculator">
                          See Detailed Breakdown
                          <ArrowRight className="w-4 h-4 ml-2" />
                        </Link>
                      </Button>
                      <Button size="sm" asChild className="flex-1" data-cta-id="cta_calculator_widget_submit">
                        <Link to="/submit-your-case">
                          Get Recovery Plan
                          <ArrowRight className="w-4 h-4 ml-2" />
                        </Link>
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
