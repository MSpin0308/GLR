import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { UserPlus, Phone, CheckCircle, AlertTriangle, XCircle, Loader2, Zap } from "lucide-react";

const BRIDGE_URL = import.meta.env.VITE_AGENT_BRIDGE_URL || window.location.origin;

interface ManualAddProps {
  type: "client" | "partner";
  onAdded?: () => void;
}

export function ManualAddDialog({ type, onAdded }: ManualAddProps) {
  const [open, setOpen] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [scoring, setScoring] = useState(false);
  const [scoreResult, setScoreResult] = useState<any>(null);

  const [form, setForm] = useState({
    fullName: "", email: "", phone: "", companyName: "",
    entityType: "individual", state: "", county: "",
    judgmentAmount: "", courtCaseNumber: "", debtorName: "",
    knowsAddress: "", knowsEmployer: "", bankruptcyStatus: "",
    previousCollection: "no", caseDetails: "", wantsCallback: false,
    referralSource: "",
    // Partner-specific
    partnerType: "client", estimatedCases: "", industry: "",
    notes: "", referralSourceOther: "",
  });

  const u = (field: string, value: any) => setForm(prev => ({ ...prev, [field]: value }));

  const runScore = async () => {
    setScoring(true);
    try {
      const res = await fetch(`${BRIDGE_URL}/api/glrs/leads/auto-score`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          state: form.state, judgment_amount: form.judgmentAmount,
          court_case_number: form.courtCaseNumber,
          knows_debtor_address: form.knowsAddress, knows_debtor_employer: form.knowsEmployer,
          debtor_bankruptcy_status: form.bankruptcyStatus,
          phone: form.phone, email: form.email,
        })
      });
      setScoreResult(await res.json());
    } catch { toast.error("Scoring failed"); }
    finally { setScoring(false); }
  };

  const handleSubmit = async () => {
    if (!form.fullName || !form.email || !form.phone) {
      toast.error("Name, email, and phone are required"); return;
    }
    setProcessing(true);
    try {
      if (type === "client") {
        const { error } = await supabase.from("leads").insert({
          full_name: form.fullName, email: form.email, phone: form.phone,
          state: form.state || null, county: form.county || null,
          judgment_amount: form.judgmentAmount || null,
          court_case_number: form.courtCaseNumber || null,
          debtor_name: form.debtorName || null,
          client_type: form.entityType === "individual" ? "individual" : "business",
          knows_debtor_address: form.knowsAddress || null,
          knows_debtor_employer: form.knowsEmployer || null,
          debtor_bankruptcy_status: form.bankruptcyStatus || null,
          previous_collection_attempts: form.previousCollection === "yes",
          case_details: form.caseDetails || null,
          wants_callback: false,
          referral_source: form.referralSource === "other" ? `other: ${form.referralSourceOther}` : (form.referralSource || "phone_intake"),
          status: scoreResult?.recommendation === "auto_qualify" ? "qualified" : "new",
          lead_score: scoreResult?.score || 0,
          notes: `Phone intake by staff. ${form.companyName ? `Company: ${form.companyName}. ` : ""}${form.notes || ""}`,
        });
        if (error) throw error;
        toast.success(`Client ${form.fullName} added — ${scoreResult?.recommendation === "auto_qualify" ? "qualified, invitation will be sent" : "needs review"}`);
      } else {
        const { error } = await supabase.from("partner_applications").insert({
          full_name: form.fullName, email: form.email, phone: form.phone,
          company_name: form.companyName || null,
          partner_type: form.partnerType, state: form.state || null,
          status: "pending",
          estimated_case_count: parseInt(form.estimatedCases) || 0,
          notes: `Phone intake by staff. Industry: ${form.industry || "N/A"}. ${form.notes || ""}`,
        });
        if (error) throw error;
        toast.success(`Partner ${form.fullName} added to intake queue`);
      }
      setOpen(false);
      resetForm();
      onAdded?.();
    } catch (e: any) { toast.error(e.message || "Failed"); }
    finally { setProcessing(false); }
  };

  const resetForm = () => {
    setForm({ fullName: "", email: "", phone: "", companyName: "", entityType: "individual",
      state: "", county: "", judgmentAmount: "", courtCaseNumber: "", debtorName: "",
      knowsAddress: "", knowsEmployer: "", bankruptcyStatus: "", previousCollection: "no",
      caseDetails: "", wantsCallback: false, referralSource: "", partnerType: "client",
      estimatedCases: "", industry: "", notes: "" });
    setScoreResult(null);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm(); }}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Phone className="h-4 w-4 mr-1" />
          Phone Intake
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Phone className="h-5 w-5" />
            Phone Intake — {type === "client" ? "New Client" : "New Partner"}
          </DialogTitle>
          <p className="text-sm text-muted-foreground">Fill in while on the phone — system scores in real-time</p>
        </DialogHeader>

        <div className="space-y-4">
          {/* Contact Info */}
          <div className="grid grid-cols-3 gap-3">
            <div><Label>Full Name *</Label><Input value={form.fullName} onChange={e => u("fullName", e.target.value)} placeholder="John Smith" /></div>
            <div><Label>Phone *</Label><Input value={form.phone} onChange={e => u("phone", e.target.value)} placeholder="313-555-1234" /></div>
            <div><Label>Email *</Label><Input value={form.email} onChange={e => u("email", e.target.value)} placeholder="john@email.com" /></div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div><Label>Company</Label><Input value={form.companyName} onChange={e => u("companyName", e.target.value)} placeholder="Optional" /></div>
            <div><Label>Type</Label>
              <Select value={form.entityType} onValueChange={v => u("entityType", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="individual">Individual</SelectItem><SelectItem value="business">Business</SelectItem></SelectContent>
              </Select></div>
            <div><Label>How heard about us?</Label>
              <Select value={form.referralSource} onValueChange={v => u("referralSource", v)}>
                <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="google">Google</SelectItem><SelectItem value="attorney_referral">Attorney Referral</SelectItem>
                  <SelectItem value="friend_family">Friend/Family</SelectItem><SelectItem value="social_media">Social Media</SelectItem>
                  <SelectItem value="court_website">Court Website</SelectItem><SelectItem value="property_manager">Property Manager</SelectItem>
                  <SelectItem value="other_business">Another Business</SelectItem><SelectItem value="other">Other</SelectItem>
                </SelectContent></Select>
              {form.referralSource === "other" && (
                <Input value={form.referralSourceOther || ""} onChange={e => u("referralSourceOther", e.target.value)}
                  placeholder="Please specify..." className="mt-1" />
              )}</div>
          </div>

          {type === "client" && (
            <>
              {/* Judgment Info */}
              <div className="border-t pt-3">
                <h4 className="text-sm font-semibold mb-2">Judgment Information</h4>
                <div className="grid grid-cols-3 gap-3">
                  <div><Label>State *</Label>
                    <Select value={form.state} onValueChange={v => u("state", v)}>
                      <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="MI">Michigan</SelectItem><SelectItem value="IN">Indiana</SelectItem>
                        <SelectItem value="IL">Illinois</SelectItem><SelectItem value="WI">Wisconsin</SelectItem>
                        <SelectItem value="MN">Minnesota</SelectItem>
                      </SelectContent></Select></div>
                  <div><Label>County</Label><Input value={form.county} onChange={e => u("county", e.target.value)} placeholder="Wayne" /></div>
                  <div><Label>Judgment Amount</Label><Input value={form.judgmentAmount} onChange={e => u("judgmentAmount", e.target.value)} placeholder="12500" /></div>
                </div>
                <div className="grid grid-cols-2 gap-3 mt-2">
                  <div><Label>Court Case Number</Label><Input value={form.courtCaseNumber} onChange={e => u("courtCaseNumber", e.target.value)} placeholder="2024-SC-12345" /></div>
                  <div><Label>Debtor Name</Label><Input value={form.debtorName} onChange={e => u("debtorName", e.target.value)} placeholder="Debtor's full name" /></div>
                </div>
              </div>

              {/* Screening Questions */}
              <div className="border-t pt-3">
                <h4 className="text-sm font-semibold mb-2">Screening Questions</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs">Know debtor's current address?</Label>
                    <RadioGroup value={form.knowsAddress} onValueChange={v => u("knowsAddress", v)} className="flex gap-3 mt-1">
                      <div className="flex items-center gap-1"><RadioGroupItem value="yes" id="ka-y" /><Label htmlFor="ka-y" className="text-xs">Yes</Label></div>
                      <div className="flex items-center gap-1"><RadioGroupItem value="no" id="ka-n" /><Label htmlFor="ka-n" className="text-xs">No</Label></div>
                      <div className="flex items-center gap-1"><RadioGroupItem value="unsure" id="ka-u" /><Label htmlFor="ka-u" className="text-xs">Unsure</Label></div>
                    </RadioGroup>
                  </div>
                  <div>
                    <Label className="text-xs">Know where debtor is employed?</Label>
                    <RadioGroup value={form.knowsEmployer} onValueChange={v => u("knowsEmployer", v)} className="flex gap-3 mt-1">
                      <div className="flex items-center gap-1"><RadioGroupItem value="yes" id="ke-y" /><Label htmlFor="ke-y" className="text-xs">Yes</Label></div>
                      <div className="flex items-center gap-1"><RadioGroupItem value="no" id="ke-n" /><Label htmlFor="ke-n" className="text-xs">No</Label></div>
                      <div className="flex items-center gap-1"><RadioGroupItem value="unsure" id="ke-u" /><Label htmlFor="ke-u" className="text-xs">Unsure</Label></div>
                    </RadioGroup>
                  </div>
                  <div>
                    <Label className="text-xs">Has debtor filed for bankruptcy?</Label>
                    <RadioGroup value={form.bankruptcyStatus} onValueChange={v => u("bankruptcyStatus", v)} className="flex gap-3 mt-1">
                      <div className="flex items-center gap-1"><RadioGroupItem value="no" id="bk-n" /><Label htmlFor="bk-n" className="text-xs">No</Label></div>
                      <div className="flex items-center gap-1"><RadioGroupItem value="yes" id="bk-y" /><Label htmlFor="bk-y" className="text-xs">Yes</Label></div>
                      <div className="flex items-center gap-1"><RadioGroupItem value="unknown" id="bk-u" /><Label htmlFor="bk-u" className="text-xs">Unknown</Label></div>
                    </RadioGroup>
                  </div>
                  <div>
                    <Label className="text-xs">Previous collection attempts?</Label>
                    <RadioGroup value={form.previousCollection} onValueChange={v => u("previousCollection", v)} className="flex gap-3 mt-1">
                      <div className="flex items-center gap-1"><RadioGroupItem value="no" id="pc-n" /><Label htmlFor="pc-n" className="text-xs">No</Label></div>
                      <div className="flex items-center gap-1"><RadioGroupItem value="yes" id="pc-y" /><Label htmlFor="pc-y" className="text-xs">Yes</Label></div>
                    </RadioGroup>
                  </div>
                </div>
              </div>

              {/* Live Score */}
              <Card className="border-primary/20 bg-primary/5">
                <CardContent className="pt-3 pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Zap className="h-4 w-4 text-primary" />
                      <span className="text-sm font-medium">Live Score</span>
                      {scoreResult && (
                        <Badge variant={scoreResult.recommendation === "auto_qualify" ? "default" :
                          scoreResult.recommendation === "review" ? "secondary" : "destructive"}>
                          {scoreResult.score}/100 — {scoreResult.recommendation === "auto_qualify" ? "Qualified" :
                            scoreResult.recommendation === "review" ? "Needs Review" : "Reject"}
                        </Badge>
                      )}
                    </div>
                    <Button size="sm" variant="outline" onClick={runScore} disabled={scoring || !form.state}>
                      {scoring ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Zap className="h-3 w-3 mr-1" />}
                      Score Now
                    </Button>
                  </div>
                  {scoreResult && (
                    <div className="mt-2 text-xs space-y-0.5">
                      {scoreResult.breakdown?.map((b: any, i: number) => (
                        <div key={i} className="flex justify-between">
                          <span>{b.rule}</span>
                          <span className={b.points > 0 ? "text-green-600" : "text-muted-foreground"}>+{b.points}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          )}

          {type === "partner" && (
            <div className="border-t pt-3">
              <h4 className="text-sm font-semibold mb-2">Partnership Details</h4>
              <div className="grid grid-cols-3 gap-3">
                <div><Label>Partner Type</Label>
                  <Select value={form.partnerType} onValueChange={v => u("partnerType", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="client">Client Partner</SelectItem>
                      <SelectItem value="referral">Referral Partner</SelectItem>
                      <SelectItem value="both">Both</SelectItem>
                    </SelectContent></Select></div>
                <div><Label>State</Label>
                  <Select value={form.state} onValueChange={v => u("state", v)}>
                    <SelectTrigger><SelectValue placeholder="Primary state" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="MI">Michigan</SelectItem><SelectItem value="IN">Indiana</SelectItem>
                      <SelectItem value="IL">Illinois</SelectItem><SelectItem value="WI">Wisconsin</SelectItem>
                      <SelectItem value="MN">Minnesota</SelectItem>
                    </SelectContent></Select></div>
                <div><Label>Est. Monthly Cases</Label><Input value={form.estimatedCases} onChange={e => u("estimatedCases", e.target.value)} type="number" placeholder="5" /></div>
              </div>
              <div className="mt-2"><Label>Industry</Label><Input value={form.industry} onChange={e => u("industry", e.target.value)} placeholder="Law firm, property management, etc." /></div>
            </div>
          )}

          {/* Notes */}
          <div><Label>Call Notes</Label><Textarea value={form.notes} onChange={e => u("notes", e.target.value)} placeholder="Notes from the conversation..." rows={2} /></div>
        </div>

        <DialogFooter className="flex gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={processing || !form.fullName || !form.email || !form.phone}>
            {processing ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <UserPlus className="h-4 w-4 mr-1" />}
            {type === "client" ? "Add Client & Send Invite" : "Add Partner Application"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
