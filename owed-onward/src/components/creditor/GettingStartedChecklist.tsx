import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle, Circle, ArrowRight, FileText, Upload, Stamp, CreditCard } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface Step {
  id: string;
  label: string;
  description: string;
  href: string;
  icon: React.ElementType;
  completed: boolean;
}

export function GettingStartedChecklist() {
  const navigate = useNavigate();
  const [steps, setSteps] = useState<Step[]>([]);
  const [loading, setLoading] = useState(true);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const checkProgress = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Check if user has dismissed the checklist
      const saved = localStorage.getItem(`glrs_checklist_dismissed_${user.id}`);
      if (saved === "true") { setDismissed(true); setLoading(false); return; }

      // Check cases
      const { count: caseCount } = await supabase.from("cases").select("*", { count: "exact", head: true }).eq("creditor_id", user.id);
      
      // Check contracts
      const { count: signedContracts } = await supabase.from("case_documents")
        .select("*", { count: "exact", head: true })
        .eq("uploaded_by", user.id)
        .eq("document_type", "contract")
        .not("signed_at", "is", null);

      // Check acknowledgments
      const { count: notarized } = await supabase.from("case_documents")
        .select("*", { count: "exact", head: true })
        .eq("uploaded_by", user.id)
        .eq("document_type", "acknowledgment")
        .eq("notary_status", "completed");

      // Check profile completeness
      const { data: profile } = await supabase.from("profiles").select("full_name, phone").eq("id", user.id).maybeSingle();
      const profileComplete = !!(profile?.full_name && profile?.phone);

      setSteps([
        {
          id: "profile", label: "Complete your profile", description: "Add your name, phone, and organization details.",
          href: "/creditor/settings", icon: CreditCard, completed: profileComplete
        },
        {
          id: "submit", label: "Submit your first case", description: "Enter your judgment details so we can evaluate it.",
          href: "/creditor/cases/new", icon: Upload, completed: (caseCount || 0) > 0
        },
        {
          id: "contract", label: "Sign the service agreement", description: "Review and sign the assignment contract for your case.",
          href: "/creditor/contracts", icon: FileText, completed: (signedContracts || 0) > 0
        },
        {
          id: "notarize", label: "Notarize the acknowledgment", description: "Get the Acknowledgment of Assignment notarized and upload it.",
          href: "/creditor/acknowledgments", icon: Stamp, completed: (notarized || 0) > 0
        },
      ]);
      setLoading(false);
    };
    checkProgress();
  }, []);

  const handleDismiss = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) localStorage.setItem(`glrs_checklist_dismissed_${user.id}`, "true");
    setDismissed(true);
  };

  if (loading || dismissed) return null;

  const completedCount = steps.filter(s => s.completed).length;
  const allDone = completedCount === steps.length;
  if (allDone) return null; // Hide when everything's done

  const nextStep = steps.find(s => !s.completed);

  return (
    <Card className="border-primary/20 bg-primary/5 mb-6">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Getting Started — {completedCount} of {steps.length} complete</CardTitle>
          <Button variant="ghost" size="sm" onClick={handleDismiss} className="text-xs text-muted-foreground">Dismiss</Button>
        </div>
        <div className="w-full bg-primary/10 rounded-full h-2 mt-2">
          <div className="bg-primary h-2 rounded-full transition-all" style={{ width: `${(completedCount / steps.length) * 100}%` }} />
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {steps.map(step => {
          const Icon = step.icon;
          return (
            <div
              key={step.id}
              className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                step.completed ? "opacity-60" : "hover:bg-primary/10"
              }`}
              onClick={() => !step.completed && navigate(step.href)}
            >
              {step.completed ? (
                <CheckCircle className="h-5 w-5 text-green-500 shrink-0" />
              ) : (
                <Circle className="h-5 w-5 text-muted-foreground shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-medium ${step.completed ? "line-through" : ""}`}>{step.label}</p>
                <p className="text-xs text-muted-foreground">{step.description}</p>
              </div>
              {!step.completed && <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
