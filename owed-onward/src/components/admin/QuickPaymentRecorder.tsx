import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { DollarSign, Plus } from "lucide-react";

const PAYMENT_SOURCES = [
  { value: "check_employer", label: "Check from Employer (Garnishment)" },
  { value: "check_debtor", label: "Check from Debtor" },
  { value: "check_sheriff", label: "Check from Sheriff/Levy" },
  { value: "check_court", label: "Check from Court" },
  { value: "ach", label: "ACH Transfer" },
  { value: "wire", label: "Wire Transfer" },
  { value: "debtor_card", label: "Credit Card (Phone Payment)" },
  { value: "other", label: "Other" },
];

interface QuickPaymentRecorderProps {
  caseId: string;
  caseNumber?: string;
  debtorName?: string;
  onPaymentRecorded?: () => void;
}

export function QuickPaymentRecorder({ caseId, caseNumber, debtorName, onPaymentRecorded }: QuickPaymentRecorderProps) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [source, setSource] = useState("");
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split("T")[0]);
  const [checkNumber, setCheckNumber] = useState("");
  const [payerName, setPayerName] = useState("");
  const [notes, setNotes] = useState("");
  const [processing, setProcessing] = useState(false);

  const handleSubmit = async () => {
    if (!amount || !source) {
      toast.error("Amount and source are required");
      return;
    }

    setProcessing(true);
    try {
      const { error } = await supabase.from("payments").insert({
        case_id: caseId,
        amount: parseFloat(amount),
        source,
        payment_date: paymentDate,
        status: "pending",
        reference_number: checkNumber || null,
        payer_name: payerName || null,
        notes: notes || null,
        recorded_by: (await supabase.auth.getUser()).data.user?.id,
      });

      if (error) throw error;

      toast.success(`Payment of $${parseFloat(amount).toLocaleString()} recorded`);
      setOpen(false);
      setAmount("");
      setSource("");
      setCheckNumber("");
      setPayerName("");
      setNotes("");
      onPaymentRecorded?.();
    } catch (e: any) {
      toast.error(e.message || "Failed to record payment");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1">
          <Plus className="h-3 w-3" />
          <DollarSign className="h-3 w-3" />
          Record Payment
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Record Payment</DialogTitle>
          {caseNumber && <p className="text-sm text-muted-foreground">Case: {caseNumber} — {debtorName}</p>}
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Amount *</Label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00" className="pl-9" />
              </div>
            </div>
            <div>
              <Label>Date</Label>
              <Input type="date" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} />
            </div>
          </div>
          <div>
            <Label>Source *</Label>
            <Select value={source} onValueChange={setSource}>
              <SelectTrigger><SelectValue placeholder="Select source..." /></SelectTrigger>
              <SelectContent>
                {PAYMENT_SOURCES.map(s => (
                  <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Check/Reference #</Label>
              <Input value={checkNumber} onChange={(e) => setCheckNumber(e.target.value)} placeholder="Optional" />
            </div>
            <div>
              <Label>Payer Name</Label>
              <Input value={payerName} onChange={(e) => setPayerName(e.target.value)} placeholder="Optional" />
            </div>
          </div>
          <div>
            <Label>Notes</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional notes..." rows={2} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={processing || !amount || !source}>
            {processing ? "Recording..." : `Record $${amount || "0.00"}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
