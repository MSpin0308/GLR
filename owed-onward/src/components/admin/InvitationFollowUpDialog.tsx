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
import { Mail, Send, UserPlus } from "lucide-react";

export interface InvitationFollowUpData {
  template: string;
  customMessage?: string;
}

interface InvitationFollowUpDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leadName: string;
  leadEmail: string;
  invitationLink: string;
  onSend: (data: InvitationFollowUpData) => Promise<void>;
  processing?: boolean;
}

const INVITATION_TEMPLATES = [
  {
    value: "tried_to_reach",
    label: "We Tried to Reach You",
    description: "Follow-up when calls went unanswered",
    preview: "We attempted to contact you about completing your account setup. Please call us back or use your invitation link to create your account and start submitting cases.",
  },
  {
    value: "complete_account",
    label: "Complete Your Account Setup",
    description: "Direct call-to-action to create account",
    preview: "Your invitation to start recovering your judgments is waiting! Create your account now to begin submitting your cases. It only takes a few minutes.",
  },
  {
    value: "start_submitting",
    label: "Start Submitting Cases Now",
    description: "Urgency-focused message",
    preview: "Don't wait - your debt recovery starts when you create your account. Click the link below to get started today and let us help you recover what you're owed.",
  },
  {
    value: "expires_soon",
    label: "Your Invitation Expires Soon",
    description: "Expiration warning",
    preview: "Your account invitation will expire soon. Create your account now to avoid having to request a new invitation. Don't miss out on recovering your judgments.",
  },
  {
    value: "custom",
    label: "Custom Message",
    description: "Write your own follow-up message",
    preview: "",
  },
];

export function InvitationFollowUpDialog({
  open,
  onOpenChange,
  leadName,
  leadEmail,
  invitationLink,
  onSend,
  processing = false,
}: InvitationFollowUpDialogProps) {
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

  const selectedTemplate = INVITATION_TEMPLATES.find((t) => t.value === template);
  const isValid = template && (template !== "custom" || customMessage.trim());

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-primary" />
            Send Invitation Follow-Up
          </DialogTitle>
          <DialogDescription>
            Send a follow-up email to <strong>{leadName}</strong> at {leadEmail} to encourage account creation.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-3">
            <Label>Select Template</Label>
            <RadioGroup value={template} onValueChange={setTemplate}>
              {INVITATION_TEMPLATES.map((t) => (
                <div
                  key={t.value}
                  className={`flex items-start space-x-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                    template === t.value
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/50"
                  }`}
                  onClick={() => setTemplate(t.value)}
                >
                  <RadioGroupItem value={t.value} id={`inv-${t.value}`} className="mt-0.5" />
                  <div className="flex-1">
                    <Label htmlFor={`inv-${t.value}`} className="cursor-pointer font-medium">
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
              <Label htmlFor="invCustomMessage">Your Message *</Label>
              <Textarea
                id="invCustomMessage"
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                placeholder="Write your custom follow-up message..."
                rows={4}
              />
              <p className="text-xs text-muted-foreground">
                The invitation link will be automatically included at the end of your message.
              </p>
            </div>
          ) : selectedTemplate?.preview ? (
            <div className="p-3 bg-muted rounded-lg text-sm">
              <p className="text-muted-foreground text-xs mb-1">Preview:</p>
              <p>{selectedTemplate.preview}</p>
              <p className="text-xs text-primary mt-2">+ Invitation link will be included</p>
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

export function getInvitationTemplateSubject(template: string): string {
  switch (template) {
    case "tried_to_reach":
      return "We Tried to Reach You - Complete Your Account Setup";
    case "complete_account":
      return "Your Account is Waiting - Great Lakes Recovery Solutions";
    case "start_submitting":
      return "Start Recovering Your Judgments Today";
    case "expires_soon":
      return "Action Required: Your Invitation Expires Soon";
    default:
      return "Follow-Up from Great Lakes Recovery Solutions";
  }
}

export function getInvitationTemplateBody(template: string, leadName: string, invitationLink: string): string {
  const firstName = leadName.split(" ")[0];
  const greeting = `Dear ${firstName},\n\n`;
  const linkSection = `\n\nClick here to create your account and start submitting cases:\n${invitationLink}`;
  const signature = `\n\nBest regards,\nGreat Lakes Recovery Solutions\n(877) 355-7427\ninfo@greatlakesrecovery.com`;

  switch (template) {
    case "tried_to_reach":
      return (
        greeting +
        `We attempted to contact you about completing your account setup but were unable to reach you.\n\n` +
        `Your invitation to join Great Lakes Recovery Solutions is still active. Create your account to start submitting your judgment cases and let us help you recover the money you're owed.\n\n` +
        `Please call us back at (877) 355-7427 if you have any questions.` +
        linkSection +
        signature
      );
    case "complete_account":
      return (
        greeting +
        `Your invitation to start recovering your judgments is waiting!\n\n` +
        `Creating your account only takes a few minutes. Once registered, you can:\n` +
        `• Submit your judgment cases for recovery\n` +
        `• Track the progress of your cases\n` +
        `• Access your client dashboard 24/7\n\n` +
        `Don't wait - start recovering what you're owed today.` +
        linkSection +
        signature
      );
    case "start_submitting":
      return (
        greeting +
        `Don't wait - your debt recovery starts when you create your account!\n\n` +
        `Every day that passes is another day you're not recovering your judgment. We're ready to help you collect the money you're owed, but first you need to complete your account setup.\n\n` +
        `The process is quick and easy. Click the link below to get started today.` +
        linkSection +
        signature
      );
    case "expires_soon":
      return (
        greeting +
        `Your account invitation will expire soon!\n\n` +
        `We sent you an invitation to join Great Lakes Recovery Solutions, but we haven't seen you create your account yet. Please complete your registration before your invitation expires to avoid having to request a new one.\n\n` +
        `If you have any questions or need assistance, please call us at (877) 355-7427.` +
        linkSection +
        signature
      );
    default:
      return greeting + linkSection + signature;
  }
}
