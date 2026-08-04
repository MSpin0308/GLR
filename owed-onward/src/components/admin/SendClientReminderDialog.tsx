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
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Send, Mail, Clock, FileText, AlertTriangle, Phone } from "lucide-react";

interface SendClientReminderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organizationId: string;
  organizationName: string;
  organizationEmail: string;
  accountStatus: string;
  caseCount: number;
  pendingCaseCount: number;
}

type ReminderType = 
  | "complete_profile"
  | "submit_first_case"
  | "follow_up_stale"
  | "cases_pending_review"
  | "need_additional_info"
  | "custom";

interface ReminderTemplate {
  type: ReminderType;
  label: string;
  subject: string;
  body: string;
  icon: React.ElementType;
  recommended?: boolean;
}

export function SendClientReminderDialog({
  open,
  onOpenChange,
  organizationId,
  organizationName,
  organizationEmail,
  accountStatus,
  caseCount,
  pendingCaseCount,
}: SendClientReminderDialogProps) {
  const [selectedType, setSelectedType] = useState<ReminderType | "">("");
  const [customMessage, setCustomMessage] = useState("");
  const [isSending, setIsSending] = useState(false);

  const getRecommendedTemplate = (): ReminderType => {
    if (accountStatus === "new_signup" && caseCount === 0) return "submit_first_case";
    if (caseCount === 0) return "follow_up_stale";
    if (pendingCaseCount > 0) return "cases_pending_review";
    return "submit_first_case";
  };

  const templates: ReminderTemplate[] = [
    {
      type: "complete_profile",
      label: "Complete Your Profile",
      subject: "Complete Your Profile to Get Started",
      body: `Hi ${organizationName},\n\nWe noticed your account profile is incomplete. Please take a moment to fill in your organization details so we can better serve you.\n\nIf you have any questions, don't hesitate to reach out.`,
      icon: FileText,
      recommended: accountStatus === "new_signup" && caseCount === 0,
    },
    {
      type: "submit_first_case",
      label: "Submit Your First Case",
      subject: "Ready to Submit Your First Case?",
      body: `Hi ${organizationName},\n\nWe're excited to have you on board! When you're ready, you can submit your first judgment case through our portal.\n\nOur team is here to help guide you through the process. Feel free to reach out if you have any questions.`,
      icon: FileText,
      recommended: caseCount === 0,
    },
    {
      type: "follow_up_stale",
      label: "Follow Up (Stale Account)",
      subject: "We Haven't Heard From You - Need Help?",
      body: `Hi ${organizationName},\n\nWe noticed it's been a while since you signed up, and we wanted to check in. Is there anything we can help you with?\n\nIf you're having trouble getting started or have questions about our services, please don't hesitate to give us a call or reply to this email.`,
      icon: AlertTriangle,
      recommended: caseCount === 0 && accountStatus !== "new_signup",
    },
    {
      type: "cases_pending_review",
      label: "Cases Being Reviewed",
      subject: "Your Cases Are Under Review",
      body: `Hi ${organizationName},\n\nThank you for submitting your cases. Our team is currently reviewing them and will be in touch shortly with next steps.\n\nIf you have any questions in the meantime, please don't hesitate to reach out.`,
      icon: Clock,
      recommended: pendingCaseCount > 0,
    },
    {
      type: "need_additional_info",
      label: "Need Additional Information",
      subject: "Additional Information Needed for Your Cases",
      body: `Hi ${organizationName},\n\nWe're reviewing your submitted cases and need some additional information to proceed. Could you please provide:\n\n- [Specific information needed]\n\nPlease log in to your portal or reply to this email with the requested details.`,
      icon: Mail,
    },
    {
      type: "custom",
      label: "Custom Message",
      subject: "Message from Judgment Recovery Services",
      body: "",
      icon: Send,
    },
  ];

  const selectedTemplate = templates.find((t) => t.type === selectedType);

  const handleSend = async () => {
    if (!selectedType) {
      toast.error("Please select a reminder type");
      return;
    }

    setIsSending(true);
    try {
      const template = templates.find((t) => t.type === selectedType);
      
      const { error } = await supabase.functions.invoke("send-client-reminder", {
        body: {
          organization_id: organizationId,
          client_name: organizationName,
          client_email: organizationEmail,
          reminder_type: selectedType,
          custom_message: selectedType === "custom" ? customMessage : undefined,
          subject: template?.subject,
        },
      });

      if (error) throw error;

      toast.success(`Reminder sent to ${organizationEmail}`);
      onOpenChange(false);
      setSelectedType("");
      setCustomMessage("");
    } catch (error: any) {
      console.error("Error sending reminder:", error);
      toast.error(`Failed to send reminder: ${error.message}`);
    } finally {
      setIsSending(false);
    }
  };

  const recommendedType = getRecommendedTemplate();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="h-5 w-5" />
            Send Reminder
          </DialogTitle>
          <DialogDescription>
            Send a reminder email to {organizationName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Recipient Info */}
          <Card className="bg-muted/50">
            <CardContent className="p-3">
              <div className="flex items-center gap-2 text-sm">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">{organizationEmail}</span>
              </div>
            </CardContent>
          </Card>

          {/* Template Selection */}
          <div className="space-y-2">
            <Label>Reminder Type</Label>
            <Select value={selectedType} onValueChange={(v) => setSelectedType(v as ReminderType)}>
              <SelectTrigger>
                <SelectValue placeholder="Select a reminder type..." />
              </SelectTrigger>
              <SelectContent>
                {templates.map((template) => {
                  const Icon = template.icon;
                  return (
                    <SelectItem key={template.type} value={template.type}>
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4" />
                        <span>{template.label}</span>
                        {template.type === recommendedType && (
                          <Badge variant="secondary" className="ml-2 text-xs">
                            Recommended
                          </Badge>
                        )}
                      </div>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          {/* Preview or Custom Message */}
          {selectedType && (
            <div className="space-y-2">
              <Label>
                {selectedType === "custom" ? "Your Message" : "Message Preview"}
              </Label>
              {selectedType === "custom" ? (
                <Textarea
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  placeholder="Enter your custom message..."
                  className="min-h-[150px]"
                />
              ) : (
                <Card className="bg-muted/30">
                  <CardContent className="p-3">
                    <p className="text-xs text-muted-foreground mb-1">
                      Subject: {selectedTemplate?.subject}
                    </p>
                    <p className="text-sm whitespace-pre-line">
                      {selectedTemplate?.body}
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSend}
            disabled={!selectedType || (selectedType === "custom" && !customMessage) || isSending}
          >
            {isSending ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                Sending...
              </>
            ) : (
              <>
                <Send className="h-4 w-4 mr-2" />
                Send Reminder
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
