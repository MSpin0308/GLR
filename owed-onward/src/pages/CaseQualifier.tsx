import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, TrendingUp, Clock, DollarSign, AlertCircle } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import Footer from "@/components/Footer";
import { Navigation } from "@/components/Navigation";
import { SEO } from "@/components/SEO";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface QuizAnswers {
  judgmentAmount: string;
  judgmentDate: string;
  state: string;
  knowsLocation: string;
  knowsEmployment: string;
  ownsProperty: string;
  hasBankruptcy: string;
  previousAttempts: string;
  attemptMethods: string[];
  currentStatus: string;
  primaryGoal: string;
  timeline: string;
}

export default function CaseQualifier() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [answers, setAnswers] = useState<QuizAnswers>({
    judgmentAmount: "",
    judgmentDate: "",
    state: "",
    knowsLocation: "",
    knowsEmployment: "",
    ownsProperty: "",
    hasBankruptcy: "",
    previousAttempts: "",
    attemptMethods: [],
    currentStatus: "",
    primaryGoal: "",
    timeline: "",
  });
  const [score, setScore] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const totalSteps = 4;
  const progress = (step / totalSteps) * 100;

  const calculateScore = () => {
    let calculatedScore = 50; // Base score

    // Judgment age (newer = better)
    if (answers.judgmentDate) {
      const judgmentAge = (Date.now() - new Date(answers.judgmentDate).getTime()) / (1000 * 60 * 60 * 24 * 365);
      if (judgmentAge < 2) calculatedScore += 15;
      else if (judgmentAge < 5) calculatedScore += 10;
      else if (judgmentAge < 10) calculatedScore += 5;
    }

    // Debtor intelligence
    if (answers.knowsLocation === "yes") calculatedScore += 10;
    if (answers.knowsEmployment === "yes") calculatedScore += 15;
    if (answers.ownsProperty === "yes") calculatedScore += 10;
    if (answers.hasBankruptcy === "no") calculatedScore += 10;

    // Previous attempts (persistence is good)
    if (answers.previousAttempts === "yes") calculatedScore += 5;

    // Reasonable goals
    if (answers.primaryGoal === "settlement") calculatedScore += 5;
    if (answers.timeline === "flexible") calculatedScore += 5;

    return Math.min(100, Math.max(30, calculatedScore));
  };

  const getRecommendation = (score: number) => {
    if (score >= 80) {
      return {
        likelihood: "Excellent",
        methods: "Wage garnishment + Bank levy",
        timeline: "60-90 days",
        recoveryRange: "85-95%",
        color: "text-accent",
      };
    } else if (score >= 65) {
      return {
        likelihood: "Good",
        methods: "Asset discovery + Employment garnishment",
        timeline: "90-120 days",
        recoveryRange: "70-85%",
        color: "text-primary",
      };
    } else if (score >= 50) {
      return {
        likelihood: "Moderate",
        methods: "Skip trace + Property lien",
        timeline: "120-180 days",
        recoveryRange: "50-70%",
        color: "text-yellow-600",
      };
    } else {
      return {
        likelihood: "Challenging",
        methods: "Long-term monitoring + Asset waiting period",
        timeline: "6+ months",
        recoveryRange: "30-50%",
        color: "text-orange-600",
      };
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    const calculatedScore = calculateScore();
    setScore(calculatedScore);

    // Save quiz results to database
    try {
      const sessionId = sessionStorage.getItem('session_id') || `session_${Date.now()}`;
      sessionStorage.setItem('session_id', sessionId);

      await supabase.from('quiz_results').insert({
        session_id: sessionId,
        answers: answers as any,
        recovery_score: calculatedScore,
      });

      // Store in sessionStorage for pre-filling case submission
      sessionStorage.setItem('quiz_data', JSON.stringify({
        judgmentAmount: answers.judgmentAmount,
        judgmentDate: answers.judgmentDate,
        state: answers.state,
      }));
    } catch (error) {
      console.error('Error saving quiz results:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-foreground mb-6">Basic Judgment Information</h2>
            
            <div>
              <Label htmlFor="amount">What is the judgment amount?</Label>
              <Input
                id="amount"
                type="number"
                placeholder="$5,000"
                value={answers.judgmentAmount}
                onChange={(e) => setAnswers({ ...answers, judgmentAmount: e.target.value })}
                className="mt-2"
              />
            </div>

            <div>
              <Label htmlFor="date">When was the judgment entered?</Label>
              <Input
                id="date"
                type="date"
                value={answers.judgmentDate}
                onChange={(e) => setAnswers({ ...answers, judgmentDate: e.target.value })}
                className="mt-2"
              />
            </div>

            <div>
              <Label htmlFor="state">In which state was the judgment obtained?</Label>
              <Select value={answers.state} onValueChange={(val) => setAnswers({ ...answers, state: val })}>
                <SelectTrigger id="state" className="mt-2">
                  <SelectValue placeholder="Select state" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MI">Michigan</SelectItem>
                  <SelectItem value="IN">Indiana</SelectItem>
                  <SelectItem value="IL">Illinois</SelectItem>
                  <SelectItem value="WI">Wisconsin</SelectItem>
                  <SelectItem value="MN">Minnesota</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button 
              onClick={() => setStep(2)} 
              disabled={!answers.judgmentAmount || !answers.judgmentDate || !answers.state}
              className="w-full"
            >
              Continue
            </Button>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-foreground mb-6">What Do You Know About the Debtor?</h2>

            <div>
              <Label className="mb-3 block">Do you know where the debtor currently lives?</Label>
              <RadioGroup value={answers.knowsLocation} onValueChange={(val) => setAnswers({ ...answers, knowsLocation: val })}>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="yes" id="location-yes" />
                  <Label htmlFor="location-yes">Yes, I have their current address</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="no" id="location-no" />
                  <Label htmlFor="location-no">No, they've moved</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="unsure" id="location-unsure" />
                  <Label htmlFor="location-unsure">Not sure</Label>
                </div>
              </RadioGroup>
            </div>

            <div>
              <Label className="mb-3 block">Do you know where they currently work?</Label>
              <RadioGroup value={answers.knowsEmployment} onValueChange={(val) => setAnswers({ ...answers, knowsEmployment: val })}>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="yes" id="work-yes" />
                  <Label htmlFor="work-yes">Yes, I know their employer</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="no" id="work-no" />
                  <Label htmlFor="work-no">No, I don't know</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="unsure" id="work-unsure" />
                  <Label htmlFor="work-unsure">They may be self-employed</Label>
                </div>
              </RadioGroup>
            </div>

            <div>
              <Label className="mb-3 block">Do they own any property (home, vehicle, etc.)?</Label>
              <RadioGroup value={answers.ownsProperty} onValueChange={(val) => setAnswers({ ...answers, ownsProperty: val })}>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="yes" id="property-yes" />
                  <Label htmlFor="property-yes">Yes, they own property</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="no" id="property-no" />
                  <Label htmlFor="property-no">No property I'm aware of</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="unsure" id="property-unsure" />
                  <Label htmlFor="property-unsure">Not sure</Label>
                </div>
              </RadioGroup>
            </div>

            <div>
              <Label className="mb-3 block">Have they filed for bankruptcy?</Label>
              <RadioGroup value={answers.hasBankruptcy} onValueChange={(val) => setAnswers({ ...answers, hasBankruptcy: val })}>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="yes" id="bankruptcy-yes" />
                  <Label htmlFor="bankruptcy-yes">Yes</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="no" id="bankruptcy-no" />
                  <Label htmlFor="bankruptcy-no">No</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="unsure" id="bankruptcy-unsure" />
                  <Label htmlFor="bankruptcy-unsure">Not sure</Label>
                </div>
              </RadioGroup>
            </div>

            <div className="flex gap-4">
              <Button variant="outline" onClick={() => setStep(1)} className="flex-1">
                Back
              </Button>
              <Button 
                onClick={() => setStep(3)} 
                disabled={!answers.knowsLocation || !answers.knowsEmployment || !answers.ownsProperty || !answers.hasBankruptcy}
                className="flex-1"
              >
                Continue
              </Button>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-foreground mb-6">Previous Collection Attempts</h2>

            <div>
              <Label className="mb-3 block">Have you tried to collect this judgment before?</Label>
              <RadioGroup value={answers.previousAttempts} onValueChange={(val) => setAnswers({ ...answers, previousAttempts: val })}>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="yes" id="attempts-yes" />
                  <Label htmlFor="attempts-yes">Yes</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="no" id="attempts-no" />
                  <Label htmlFor="attempts-no">No, this is my first attempt</Label>
                </div>
              </RadioGroup>
            </div>

            {answers.previousAttempts === "yes" && (
              <div>
                <Label className="mb-3 block">What methods have you tried?</Label>
                <div className="space-y-2">
                  {["Demand letters", "Phone calls", "Hired attorney", "Collection agency", "Other"].map((method) => (
                    <div key={method} className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id={method}
                        checked={answers.attemptMethods.includes(method)}
                        onChange={(e) => {
                          const methods = e.target.checked
                            ? [...answers.attemptMethods, method]
                            : answers.attemptMethods.filter((m) => m !== method);
                          setAnswers({ ...answers, attemptMethods: methods });
                        }}
                        className="rounded border-border"
                      />
                      <Label htmlFor={method}>{method}</Label>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <Label className="mb-3 block">What's the current status?</Label>
              <RadioGroup value={answers.currentStatus} onValueChange={(val) => setAnswers({ ...answers, currentStatus: val })}>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="still-trying" id="status-trying" />
                  <Label htmlFor="status-trying">Still actively trying</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="given-up" id="status-given-up" />
                  <Label htmlFor="status-given-up">Given up / written off</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="never-started" id="status-never" />
                  <Label htmlFor="status-never">Never started collection</Label>
                </div>
              </RadioGroup>
            </div>

            <div className="flex gap-4">
              <Button variant="outline" onClick={() => setStep(2)} className="flex-1">
                Back
              </Button>
              <Button 
                onClick={() => setStep(4)} 
                disabled={!answers.previousAttempts || !answers.currentStatus}
                className="flex-1"
              >
                Continue
              </Button>
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-foreground mb-6">Your Goals & Timeline</h2>

            <div>
              <Label className="mb-3 block">What's your primary goal?</Label>
              <RadioGroup value={answers.primaryGoal} onValueChange={(val) => setAnswers({ ...answers, primaryGoal: val })}>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="full-payment" id="goal-full" />
                  <Label htmlFor="goal-full">Get paid in full (principal + interest)</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="settlement" id="goal-settlement" />
                  <Label htmlFor="goal-settlement">Accept reasonable settlement</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="something" id="goal-something" />
                  <Label htmlFor="goal-something">Just want them to pay something</Label>
                </div>
              </RadioGroup>
            </div>

            <div>
              <Label className="mb-3 block">What's your timeline preference?</Label>
              <RadioGroup value={answers.timeline} onValueChange={(val) => setAnswers({ ...answers, timeline: val })}>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="fast" id="timeline-fast" />
                  <Label htmlFor="timeline-fast">As fast as possible</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="patient" id="timeline-patient" />
                  <Label htmlFor="timeline-patient">Willing to wait for full recovery</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="flexible" id="timeline-flexible" />
                  <Label htmlFor="timeline-flexible">Flexible, whatever works best</Label>
                </div>
              </RadioGroup>
            </div>

            <div className="flex gap-4">
              <Button variant="outline" onClick={() => setStep(3)} className="flex-1">
                Back
              </Button>
              <Button 
                onClick={handleSubmit}
                disabled={!answers.primaryGoal || !answers.timeline || loading}
                className="flex-1"
              >
                {loading ? "Calculating..." : "See My Results"}
              </Button>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  if (score !== null) {
    const recommendation = getRecommendation(score);

    return (
      <div className="min-h-screen bg-background">
        <SEO 
          title="Case Assessment Results | Recovery Likelihood Score"
          description="Your personalized judgment recovery assessment results and recommendations."
          canonical="/case-qualifier"
        />
        <Navigation />

        <section className="py-20 bg-gradient-to-b from-primary/5 to-background">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-12">
                <Badge className="mb-4" variant="secondary">
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Assessment Complete
                </Badge>
                <h1 className="text-4xl font-bold mb-4 text-foreground">Your Recovery Likelihood Score</h1>
              </div>

              {/* Score Display */}
              <Card className="mb-8 border-2 border-primary/20 shadow-lg">
                <CardContent className="pt-8 pb-8">
                  <div className="text-center">
                    <div className={`text-7xl font-bold mb-4 ${recommendation.color}`}>{score}</div>
                    <div className="text-2xl font-semibold mb-2 text-foreground">{recommendation.likelihood} Recovery Probability</div>
                    <p className="text-muted-foreground">Based on your case details and market data</p>
                  </div>
                </CardContent>
              </Card>

              {/* Recommendations */}
              <div className="grid md:grid-cols-3 gap-6 mb-8">
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-3 mb-3">
                      <TrendingUp className="w-5 h-5 text-primary" />
                      <h3 className="font-bold">Recommended Methods</h3>
                    </div>
                    <p className="text-muted-foreground text-sm">{recommendation.methods}</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-3 mb-3">
                      <Clock className="w-5 h-5 text-primary" />
                      <h3 className="font-bold">Estimated Timeline</h3>
                    </div>
                    <p className="text-muted-foreground text-sm">{recommendation.timeline}</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-3 mb-3">
                      <DollarSign className="w-5 h-5 text-primary" />
                      <h3 className="font-bold">Typical Recovery</h3>
                    </div>
                    <p className="text-muted-foreground text-sm">{recommendation.recoveryRange} of judgment</p>
                  </CardContent>
                </Card>
              </div>

              {/* Personalized Analysis */}
              <Card className="mb-8 bg-primary/5 border-primary/20">
                <CardContent className="pt-6">
                  <h3 className="font-bold text-lg mb-4 text-foreground">Your Case Analysis</h3>
                  <div className="space-y-3 text-sm">
                    {score >= 80 && (
                      <p className="text-foreground">
                        <CheckCircle2 className="w-4 h-4 inline text-accent mr-2" />
                        Excellent case profile. Strong asset indicators and good debtor information make this highly recoverable.
                      </p>
                    )}
                    {score >= 65 && score < 80 && (
                      <p className="text-foreground">
                        <CheckCircle2 className="w-4 h-4 inline text-primary mr-2" />
                        Good recovery potential. Asset discovery and employment verification will likely lead to successful collection.
                      </p>
                    )}
                    {score >= 50 && score < 65 && (
                      <p className="text-foreground">
                        <AlertCircle className="w-4 h-4 inline text-yellow-600 mr-2" />
                        Moderate challenge. Will require skip tracing and potentially longer timeline, but recovery is still probable.
                      </p>
                    )}
                    {score < 50 && (
                      <p className="text-foreground">
                        <AlertCircle className="w-4 h-4 inline text-orange-600 mr-2" />
                        Challenging case. Recovery possible but may require extended monitoring and creative enforcement strategies.
                      </p>
                    )}
                    
                    <p className="text-muted-foreground mt-4">
                      Cases similar to yours typically recover {recommendation.recoveryRange} within {recommendation.timeline}. We recommend starting with {recommendation.methods.toLowerCase()} as the primary enforcement strategy.
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* CTA */}
              <div className="text-center space-y-4">
                <Button size="lg" asChild className="w-full md:w-auto">
                  <Link to="/submit-your-case" data-cta-id="cta_quiz_submit">
                    Submit This Case for Free Evaluation
                  </Link>
                </Button>
                <p className="text-sm text-muted-foreground">
                  Your assessment data will pre-fill the case submission form
                </p>
              </div>
            </div>
          </div>
        </section>

        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <SEO 
        title="Is Your Case Worth Pursuing? | Free Judgment Recovery Assessment"
        description="Take our free 2-minute quiz to get your personalized recovery likelihood score and recommendations for your judgment case."
        canonical="/case-qualifier"
      />
      <Navigation />

      <section className="py-20 bg-gradient-to-b from-primary/5 to-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mx-auto">
            <div className="text-center mb-12">
              <Badge className="mb-4" variant="secondary">
                Free Assessment
              </Badge>
              <h1 className="text-4xl md:text-5xl font-bold mb-6 text-foreground">
                Is Your Case Worth Pursuing?
              </h1>
              <p className="text-xl text-muted-foreground">
                Answer 4 quick questions to get your personalized recovery likelihood score and strategy recommendations.
              </p>
            </div>

            <Card className="shadow-xl">
              <CardContent className="pt-8 pb-8">
                {/* Progress Bar */}
                <div className="mb-8">
                  <div className="flex justify-between text-sm text-muted-foreground mb-2">
                    <span>Step {step} of {totalSteps}</span>
                    <span>{Math.round(progress)}% Complete</span>
                  </div>
                  <Progress value={progress} className="h-2" />
                </div>

                {renderStep()}
              </CardContent>
            </Card>

            <p className="text-center text-sm text-muted-foreground mt-6">
              ⏱️ Takes less than 2 minutes • 🔒 Your information is confidential
            </p>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
