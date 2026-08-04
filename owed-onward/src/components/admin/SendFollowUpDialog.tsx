import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { Mail, Send } from "lucide-react";

export interface FollowUpData {
  template: string;
  customMessage?: string;
}

interface SendFollowUpDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leadName: string;
  leadEmail: string;
  onSend: (data: FollowUpData) => Promise<void>;
  processing?: boolean;
}

const TEMPLATES = [
  {
    value: "tried_to_reach",
    label: "We Tried to Reach You",
    description: "Standard follow-up when calls went unanswered",
    preview: "We attempted to contact you regarding your judgment recovery inquiry but were unable to reach you. Please call us back at your earliest convenience.",
  },
  {
    value: "please_call_back",
    label: "Please Call Us Back",
    description: "Request for callback with urgency",
    preview: "We're ready to discuss your case and help you recover what you're owed. Please call us at (123) 456-7890 to speak with a recovery specialist.",
  },
  {
    value: "complete_submission",
    label: "Complete Your Submission",
    description: "For incomplete submissions needing more info",
    preview: "We received your inquiry but need additional information to evaluate your case. Please visit our website to complete your submission or call us for assistance.",
  },
  {
    value: "custom",
    label: "Custom Message",
    description: "Write your own follow-up message",
    preview: "",
  },
];

export function SendFollowUpDialog({
  open,
  onOpenChange,
  leadName,
  leadEmail,
  onSend,
  processing = false,
}: SendFollowUpDialogProps) {
  const [template, setTemplate] = useState("tried_to_reach");
  const [customMessage, setCustomMessage] = useState("");

  const handleSubmit = async () => {
    if (!template) return;
    if (template === "custom" && !customMessage.trim()) return;

    await onSend({
      template,
      customMessage: template === "custom" ? customMessage : undefined,
    });

    // Reset form
    setTemplate("tried_to_reach");
    setCustomMessage("");
  };

  const selectedTemplate = TEMPLATES.find((t) => t.value === template);
  const isValid = template && (template !== "custom" || customMessage.trim());

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-primary" />
            Send Follow-Up Email
          </DialogTitle>
          <DialogDescription>
            Send a follow-up email to <strong>{leadName}</strong> at {leadEmail}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-3">
            <Label>Select Template</Label>
            <RadioGroup value={template} onValueChange={setTemplate}>
              {TEMPLATES.map((t) => (
                <div
                  key={t.value}
                  className={`flex items-start space-x-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                    template === t.value
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/50"
                  }`}
                  onClick={() => setTemplate(t.value)}
                >
                  <RadioGroupItem value={t.value} id={t.value} className="mt-0.5" />
                  <div className="flex-1">
                    <Label htmlFor={t.value} className="cursor-pointer font-medium">
                      {t.label}
                    </Label>
                    <p className="text-xs text-muted-foreground">{t.description}</p>
                  </div>
                </div>
              ))}
            </RadioGroup>
          </div>

          {template === "custom" ? (
            <div className="space-y-2">
              <Label htmlFor="customMessage">Your Message *</Label>
              <Textarea
                id="customMessage"
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                placeholder="Write your custom follow-up message..."
                rows={4}
              />
            </div>
          ) : selectedTemplate?.preview ? (
            <div className="p-3 bg-muted rounded-lg text-sm">
              <p className="text-muted-foreground text-xs mb-1">Preview:</p>
              <p>{selectedTemplate.preview}</p>
            </div>
          ) : null}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={processing}
          >
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!isValid || processing}>
            <Send className="h-4 w-4 mr-2" />
            {processing ? "Sending..." : "Send Email"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function getTemplateSubject(template: string): string {
  switch (template) {
    case "tried_to_reach":
      return "We Tried to Reach You - Great Lakes Recovery Solutions";
    case "please_call_back":
      return "Please Call Us Back - Your Judgment Recovery Inquiry";
    case "complete_submission":
      return "Action Required: Complete Your Case Submission";
    default:
      return "Follow-Up from Great Lakes Recovery Solutions";
  }
}

export function getTemplateBody(template: string, leadName: string): string {
  const greeting = `Dear ${leadName.split(" ")[0]},\n\n`;
  const signature = `\n\nBest regards,\nGreat Lakes Recovery Solutions\n(877) 355-7427\ninfo@greatlakesrecovery.com`;

  switch (template) {
    case "tried_to_reach":
      return (
        greeting +
        `We attempted to contact you regarding your judgment recovery inquiry but were unable to reach you.\n\n` +
        `We're ready to help you recover the money you're owed. Please call us back at your earliest convenience at (877) 355-7427, or reply to this email.\n\n` +
        `Our team is available Monday through Friday, 9 AM to 5 PM EST.` +
        signature
      );
    case "please_call_back":
      return (
        greeting +
        `Thank you for your interest in our judgment recovery services. We're ready to discuss your case and help you recover what you're owed.\n\n` +
        `Please call us at (877) 355-7427 to speak with a recovery specialist. Alternatively, you can reply to this email with a convenient time for us to call you.\n\n` +
        `We look forward to assisting you.` +
        signature
      );
    case "complete_submission":
      return (
        greeting +
        `We received your inquiry but need additional information to properly evaluate your case.\n\n` +
        `To proceed, please:\n` +
        `1. Visit our website at https://greatlakesrecovery.com/submit-your-case to complete your submission, or\n` +
        `2. Call us at (877) 355-7427 to provide the details over the phone\n\n` +
        `We need information about your judgment, including the judgment amount, date, and debtor information.` +
        signature
      );
    default:
      return greeting + signature;
  }
}
