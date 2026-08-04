import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calculator, ClipboardCheck, TrendingUp, ArrowRight, CheckCircle2, Clock, DollarSign, AlertCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface RecoveryToolsTabsProps {
  defaultTab?: "calculator" | "quiz";
  showFullResults?: boolean;
}

interface QuizAnswers {
  judgmentAmount: string;
  judgmentDate: string;
  state: string;
  knowsLocation: string;
  knowsEmployment: string;
  ownsProperty: string;
  hasBankruptcy: string;
}

export default function RecoveryToolsTabs({ defaultTab = "calculator", showFullResults = false }: RecoveryToolsTabsProps) {
  // Calculator state
  const [principal, setPrincipal] = useState("");
  const [judgmentDate, setJudgmentDate] = useState("");
  const [state, setState] = useState("MI");
  const [calcResult, setCalcResult] = useState<any>(null);
  const [calcLoading, setCalcLoading] = useState(false);

  // Quiz state
  const [quizStep, setQuizStep] = useState(1);
  const [quizAnswers, setQuizAnswers] = useState<QuizAnswers>({
    judgmentAmount: "",
    judgmentDate: "",
    state: "",
    knowsLocation: "",
    knowsEmployment: "",
    ownsProperty: "",
    hasBankruptcy: "",
  });
  const [quizScore, setQuizScore] = useState<number | null>(null);
  const [quizLoading, setQuizLoading] = useState(false);

  const totalQuizSteps = 2;
  const quizProgress = (quizStep / totalQuizSteps) * 100;

  // Calculator logic
  const handleCalculate = async () => {
    if (!principal || !judgmentDate) {
      toast.error("Please fill in all fields");
      return;
    }

    setCalcLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('public-calculator', {
        body: {
          principal: parseFloat(principal),
          judgment_date: judgmentDate,
          jurisdiction: state,
        },
      });

      if (error) throw error;
      setCalcResult(data);
    } catch (error) {
      console.error('Calculator error:', error);
      toast.error("Failed to calculate. Please try again.");
    } finally {
      setCalcLoading(false);
    }
  };

  // Quiz logic
  const calculateQuizScore = () => {
    let score = 50;
    
    if (quizAnswers.judgmentDate) {
      const judgmentAge = (Date.now() - new Date(quizAnswers.judgmentDate).getTime()) / (1000 * 60 * 60 * 24 * 365);
      if (judgmentAge < 2) score += 15;
      else if (judgmentAge < 5) score += 10;
      else if (judgmentAge < 10) score += 5;
    }

    if (quizAnswers.knowsLocation === "yes") score += 10;
    if (quizAnswers.knowsEmployment === "yes") score += 15;
    if (quizAnswers.ownsProperty === "yes") score += 10;
    if (quizAnswers.hasBankruptcy === "no") score += 10;

    return Math.min(100, Math.max(30, score));
  };

  const getQuizRecommendation = (score: number) => {
    if (score >= 80) {
      return { likelihood: "Excellent", color: "text-accent", recoveryRange: "85-95%" };
    } else if (score >= 65) {
      return { likelihood: "Good", color: "text-primary", recoveryRange: "70-85%" };
    } else if (score >= 50) {
      return { likelihood: "Moderate", color: "text-yellow-600", recoveryRange: "50-70%" };
    } else {
      return { likelihood: "Challenging", color: "text-orange-600", recoveryRange: "30-50%" };
    }
  };

  const handleQuizSubmit = async () => {
    setQuizLoading(true);
    const score = calculateQuizScore();
    
    try {
      const sessionId = sessionStorage.getItem('session_id') || `session_${Date.now()}`;
      sessionStorage.setItem('session_id', sessionId);

      await supabase.from('quiz_results').insert({
        session_id: sessionId,
        answers: quizAnswers as any,
        recovery_score: score,
      });

      sessionStorage.setItem('quiz_data', JSON.stringify({
        judgmentAmount: quizAnswers.judgmentAmount,
        judgmentDate: quizAnswers.judgmentDate,
        state: quizAnswers.state,
      }));
    } catch (error) {
      console.error('Error saving quiz results:', error);
    }
    
    setQuizScore(score);
    setQuizLoading(false);
  };

  const renderQuizStep = () => {
    switch (quizStep) {
      case 1:
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-foreground">Basic Judgment Info</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="quiz-amount">Judgment Amount</Label>
                <Input
                  id="quiz-amount"
                  type="number"
                  placeholder="$5,000"
                  value={quizAnswers.judgmentAmount}
                  onChange={(e) => setQuizAnswers({ ...quizAnswers, judgmentAmount: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="quiz-date">Judgment Date</Label>
                <Input
                  id="quiz-date"
                  type="date"
                  value={quizAnswers.judgmentDate}
                  onChange={(e) => setQuizAnswers({ ...quizAnswers, judgmentDate: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="quiz-state">State</Label>
                <Select value={quizAnswers.state} onValueChange={(val) => setQuizAnswers({ ...quizAnswers, state: val })}>
                  <SelectTrigger id="quiz-state">
                    <SelectValue placeholder="Select state" />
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
              onClick={() => setQuizStep(2)} 
              disabled={!quizAnswers.judgmentAmount || !quizAnswers.judgmentDate || !quizAnswers.state}
              className="w-full"
            >
              Continue
            </Button>
          </div>
        );

      case 2:
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-foreground">Debtor Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="mb-2 block text-sm">Know their current address?</Label>
                <RadioGroup value={quizAnswers.knowsLocation} onValueChange={(val) => setQuizAnswers({ ...quizAnswers, knowsLocation: val })}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="yes" id="loc-yes" />
                    <Label htmlFor="loc-yes" className="text-sm">Yes</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="no" id="loc-no" />
                    <Label htmlFor="loc-no" className="text-sm">No</Label>
                  </div>
                </RadioGroup>
              </div>
              <div>
                <Label className="mb-2 block text-sm">Know where they work?</Label>
                <RadioGroup value={quizAnswers.knowsEmployment} onValueChange={(val) => setQuizAnswers({ ...quizAnswers, knowsEmployment: val })}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="yes" id="emp-yes" />
                    <Label htmlFor="emp-yes" className="text-sm">Yes</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="no" id="emp-no" />
                    <Label htmlFor="emp-no" className="text-sm">No</Label>
                  </div>
                </RadioGroup>
              </div>
              <div>
                <Label className="mb-2 block text-sm">Do they own property?</Label>
                <RadioGroup value={quizAnswers.ownsProperty} onValueChange={(val) => setQuizAnswers({ ...quizAnswers, ownsProperty: val })}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="yes" id="prop-yes" />
                    <Label htmlFor="prop-yes" className="text-sm">Yes</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="no" id="prop-no" />
                    <Label htmlFor="prop-no" className="text-sm">No / Unsure</Label>
                  </div>
                </RadioGroup>
              </div>
              <div>
                <Label className="mb-2 block text-sm">Have they filed bankruptcy?</Label>
                <RadioGroup value={quizAnswers.hasBankruptcy} onValueChange={(val) => setQuizAnswers({ ...quizAnswers, hasBankruptcy: val })}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="no" id="bk-no" />
                    <Label htmlFor="bk-no" className="text-sm">No</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="yes" id="bk-yes" />
                    <Label htmlFor="bk-yes" className="text-sm">Yes / Unsure</Label>
                  </div>
                </RadioGroup>
              </div>
            </div>
            <div className="flex gap-4">
              <Button variant="outline" onClick={() => setQuizStep(1)} className="flex-1">
                Back
              </Button>
              <Button 
                onClick={handleQuizSubmit}
                disabled={!quizAnswers.knowsLocation || !quizAnswers.knowsEmployment || !quizAnswers.ownsProperty || !quizAnswers.hasBankruptcy || quizLoading}
                className="flex-1"
              >
                {quizLoading ? "Calculating..." : "See My Score"}
              </Button>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const renderQuizResults = () => {
    if (quizScore === null) return null;
    const recommendation = getQuizRecommendation(quizScore);

    return (
      <div className="space-y-4">
        <div className="text-center p-6 bg-primary/5 rounded-lg border border-primary/20">
          <Badge className="mb-2" variant="secondary">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Assessment Complete
          </Badge>
          <div className={`text-5xl font-bold mb-2 ${recommendation.color}`}>{quizScore}</div>
          <div className="text-lg font-semibold mb-1">{recommendation.likelihood} Recovery Probability</div>
          <p className="text-sm text-muted-foreground">Typical recovery: {recommendation.recoveryRange}</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-2">
          <Button size="sm" asChild className="flex-1" data-cta-id="cta_quiz_widget_submit">
            <Link to="/submit-your-case">
              Submit Your Case <ArrowRight className="w-4 h-4 ml-2" />
            </Link>
          </Button>
          <Button variant="outline" size="sm" asChild className="flex-1">
            <Link to="/auth">
              Sign Up Free
            </Link>
          </Button>
        </div>
        
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={() => { setQuizScore(null); setQuizStep(1); setQuizAnswers({ judgmentAmount: "", judgmentDate: "", state: "", knowsLocation: "", knowsEmployment: "", ownsProperty: "", hasBankruptcy: "" }); }}
          className="w-full"
        >
          Start Over
        </Button>
      </div>
    );
  };

  return (
    <Card className="shadow-lg border-primary/20">
      <CardContent className="pt-6">
        <Tabs defaultValue={defaultTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="calculator" className="flex items-center gap-2">
              <Calculator className="w-4 h-4" />
              Interest Calculator
            </TabsTrigger>
            <TabsTrigger value="quiz" className="flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4" />
              Case Assessment
            </TabsTrigger>
          </TabsList>

          <TabsContent value="calculator" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="calc-amount">Judgment Amount</Label>
                <Input
                  id="calc-amount"
                  type="number"
                  placeholder="$5,000"
                  value={principal}
                  onChange={(e) => setPrincipal(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="calc-date">Judgment Date</Label>
                <Input
                  id="calc-date"
                  type="date"
                  value={judgmentDate}
                  onChange={(e) => setJudgmentDate(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="calc-state">State</Label>
                <Select value={state} onValueChange={setState}>
                  <SelectTrigger id="calc-state">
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

            <Button onClick={handleCalculate} disabled={calcLoading} className="w-full">
              {calcLoading ? "Calculating..." : "Calculate Now"}
            </Button>

            {calcResult && (
              <div className="p-4 bg-primary/5 rounded-lg border border-primary/20">
                <div className="flex items-start gap-3">
                  <TrendingUp className="w-6 h-6 text-primary shrink-0 mt-1" />
                  <div className="flex-1">
                    <h4 className="font-bold text-lg mb-2">Your Estimated Recovery</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Original Judgment:</span>
                        <span className="font-bold">${calcResult.principal?.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Accrued Interest:</span>
                        <span className="font-bold text-primary">${calcResult.accrued_interest?.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center pt-2 border-t">
                        <span className="font-bold">Total Owed Today:</span>
                        <span className="font-bold text-xl text-primary">${calcResult.total_balance?.toLocaleString()}</span>
                      </div>
                    </div>

                    {!showFullResults && (
                      <div className="mt-4 flex flex-col sm:flex-row gap-2">
                        <Button size="sm" asChild className="flex-1" data-cta-id="cta_calculator_tab_submit">
                          <Link to="/submit-your-case">
                            Submit Your Case <ArrowRight className="w-4 h-4 ml-2" />
                          </Link>
                        </Button>
                        <Button variant="outline" size="sm" asChild className="flex-1">
                          <Link to="/auth">
                            Sign Up Free
                          </Link>
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="quiz">
            {quizScore !== null ? (
              renderQuizResults()
            ) : (
              <>
                <div className="mb-4">
                  <div className="flex justify-between text-sm text-muted-foreground mb-2">
                    <span>Step {quizStep} of {totalQuizSteps}</span>
                    <span>{Math.round(quizProgress)}% Complete</span>
                  </div>
                  <Progress value={quizProgress} className="h-2" />
                </div>
                {renderQuizStep()}
              </>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
