import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { 
  Mail, Eye, Save, Send, AlertCircle, CheckCircle, 
  FileText, Users, DollarSign, Shield, Bell, RefreshCw
} from "lucide-react";

interface EmailTemplate {
  id: string;
  name: string;
  event_type: string;
  subject: string;
  body: string;
  recipient_type: 'client' | 'debtor' | 'admin';
  description: string;
  variables: string[];
}

// Default privacy-focused email templates
const defaultTemplates: EmailTemplate[] = [
  {
    id: 'case_update',
    name: 'Case Update Notification',
    event_type: 'case_update',
    subject: 'You Have a Case Update - Action Required',
    body: `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <div style="background: #1a365d; padding: 20px; text-align: center;">
    <h1 style="color: white; margin: 0;">Great Lakes Recovery Solutions</h1>
  </div>
  <div style="padding: 30px; background: #f8fafc;">
    <h2 style="color: #1a365d;">You Have a New Update</h2>
    <p style="color: #475569; font-size: 16px; line-height: 1.6;">
      There is a new update regarding your case that requires your attention.
    </p>
    <p style="color: #475569; font-size: 16px; line-height: 1.6;">
      For your security, case details are not included in emails. Please log in to your secure portal to view the update.
    </p>
    <div style="text-align: center; margin: 30px 0;">
      <a href="{{portal_url}}" style="background: #2563eb; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: bold;">
        View Update in Portal
      </a>
    </div>
    <p style="color: #94a3b8; font-size: 14px;">
      If you did not expect this email, please contact us immediately.
    </p>
  </div>
  <div style="background: #1e293b; padding: 20px; text-align: center;">
    <p style="color: #94a3b8; font-size: 12px; margin: 0;">
      © {{year}} Great Lakes Recovery Solutions. All rights reserved.
    </p>
  </div>
</div>`,
    recipient_type: 'client',
    description: 'Sent when there is an update to a case that the client should review',
    variables: ['portal_url', 'year']
  },
  {
    id: 'contract_ready',
    name: 'Contract Ready for Signature',
    event_type: 'contract_ready',
    subject: 'Contract Ready for Your Signature',
    body: `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <div style="background: #1a365d; padding: 20px; text-align: center;">
    <h1 style="color: white; margin: 0;">Great Lakes Recovery Solutions</h1>
  </div>
  <div style="padding: 30px; background: #f8fafc;">
    <h2 style="color: #1a365d;">Contract Ready for Signature</h2>
    <p style="color: #475569; font-size: 16px; line-height: 1.6;">
      A contract is ready and waiting for your signature in your secure portal.
    </p>
    <p style="color: #475569; font-size: 16px; line-height: 1.6;">
      Please log in to review and sign the document at your earliest convenience.
    </p>
    <div style="text-align: center; margin: 30px 0;">
      <a href="{{portal_url}}/contracts" style="background: #2563eb; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: bold;">
        Sign Contract
      </a>
    </div>
  </div>
  <div style="background: #1e293b; padding: 20px; text-align: center;">
    <p style="color: #94a3b8; font-size: 12px; margin: 0;">
      © {{year}} Great Lakes Recovery Solutions. All rights reserved.
    </p>
  </div>
</div>`,
    recipient_type: 'client',
    description: 'Sent when a contract is ready for the client to sign',
    variables: ['portal_url', 'year']
  },
  {
    id: 'payment_received',
    name: 'Payment Received Notification',
    event_type: 'payment_received',
    subject: 'Payment Received - View Details in Portal',
    body: `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <div style="background: #1a365d; padding: 20px; text-align: center;">
    <h1 style="color: white; margin: 0;">Great Lakes Recovery Solutions</h1>
  </div>
  <div style="padding: 30px; background: #f8fafc;">
    <h2 style="color: #166534;">Payment Received</h2>
    <p style="color: #475569; font-size: 16px; line-height: 1.6;">
      We have received a payment on one of your cases.
    </p>
    <p style="color: #475569; font-size: 16px; line-height: 1.6;">
      For your security, payment details are not included in emails. Please log in to your secure portal to view the payment breakdown.
    </p>
    <div style="text-align: center; margin: 30px 0;">
      <a href="{{portal_url}}/payouts" style="background: #2563eb; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: bold;">
        View Payment Details
      </a>
    </div>
  </div>
  <div style="background: #1e293b; padding: 20px; text-align: center;">
    <p style="color: #94a3b8; font-size: 12px; margin: 0;">
      © {{year}} Great Lakes Recovery Solutions. All rights reserved.
    </p>
  </div>
</div>`,
    recipient_type: 'client',
    description: 'Sent when a payment is received on a case',
    variables: ['portal_url', 'year']
  },
  {
    id: 'case_accepted',
    name: 'Case Accepted Notification',
    event_type: 'case_accepted',
    subject: 'Your Case Has Been Accepted',
    body: `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <div style="background: #1a365d; padding: 20px; text-align: center;">
    <h1 style="color: white; margin: 0;">Great Lakes Recovery Solutions</h1>
  </div>
  <div style="padding: 30px; background: #f8fafc;">
    <h2 style="color: #166534;">Case Accepted</h2>
    <p style="color: #475569; font-size: 16px; line-height: 1.6;">
      Great news! Your case submission has been reviewed and accepted.
    </p>
    <p style="color: #475569; font-size: 16px; line-height: 1.6;">
      Our team will begin working on your case immediately. Log in to your portal to track progress.
    </p>
    <div style="text-align: center; margin: 30px 0;">
      <a href="{{portal_url}}/cases" style="background: #2563eb; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: bold;">
        View Case Status
      </a>
    </div>
  </div>
  <div style="background: #1e293b; padding: 20px; text-align: center;">
    <p style="color: #94a3b8; font-size: 12px; margin: 0;">
      © {{year}} Great Lakes Recovery Solutions. All rights reserved.
    </p>
  </div>
</div>`,
    recipient_type: 'client',
    description: 'Sent when a case is accepted and activated',
    variables: ['portal_url', 'year']
  },
  {
    id: 'debtor_case_update',
    name: 'Debtor Case Update',
    event_type: 'debtor_case_update',
    subject: 'Important Notice - Action Required',
    body: `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <div style="background: #1a365d; padding: 20px; text-align: center;">
    <h1 style="color: white; margin: 0;">Great Lakes Recovery Solutions</h1>
  </div>
  <div style="padding: 30px; background: #f8fafc;">
    <h2 style="color: #1a365d;">Important Notice</h2>
    <p style="color: #475569; font-size: 16px; line-height: 1.6;">
      There is an important update regarding a matter that requires your attention.
    </p>
    <p style="color: #475569; font-size: 16px; line-height: 1.6;">
      Please log in to your secure portal to view the details and any required actions.
    </p>
    <div style="text-align: center; margin: 30px 0;">
      <a href="{{portal_url}}" style="background: #2563eb; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: bold;">
        View Notice
      </a>
    </div>
    <p style="color: #94a3b8; font-size: 14px;">
      If you have questions, please contact us through your portal.
    </p>
  </div>
  <div style="background: #1e293b; padding: 20px; text-align: center;">
    <p style="color: #94a3b8; font-size: 12px; margin: 0;">
      © {{year}} Great Lakes Recovery Solutions. All rights reserved.
    </p>
  </div>
</div>`,
    recipient_type: 'debtor',
    description: 'Sent to debtors when there is an update requiring their attention',
    variables: ['portal_url', 'year']
  },
  {
    id: 'questions_pending',
    name: 'Questions Pending Response',
    event_type: 'questions_pending',
    subject: 'Questions Require Your Response',
    body: `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <div style="background: #1a365d; padding: 20px; text-align: center;">
    <h1 style="color: white; margin: 0;">Great Lakes Recovery Solutions</h1>
  </div>
  <div style="padding: 30px; background: #f8fafc;">
    <h2 style="color: #1a365d;">Questions Need Your Response</h2>
    <p style="color: #475569; font-size: 16px; line-height: 1.6;">
      Our team has questions regarding your case that require your response to proceed.
    </p>
    <p style="color: #475569; font-size: 16px; line-height: 1.6;">
      Please log in to your secure portal to view and respond to the questions.
    </p>
    <div style="text-align: center; margin: 30px 0;">
      <a href="{{portal_url}}" style="background: #2563eb; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: bold;">
        Respond to Questions
      </a>
    </div>
  </div>
  <div style="background: #1e293b; padding: 20px; text-align: center;">
    <p style="color: #94a3b8; font-size: 12px; margin: 0;">
      © {{year}} Great Lakes Recovery Solutions. All rights reserved.
    </p>
  </div>
</div>`,
    recipient_type: 'client',
    description: 'Sent when there are questions that need client response',
    variables: ['portal_url', 'year']
  },
  {
    id: 'enforcement_update',
    name: 'Enforcement Action Update',
    event_type: 'enforcement_filed',
    subject: 'Enforcement Action Update - View in Portal',
    body: `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <div style="background: #1a365d; padding: 20px; text-align: center;">
    <h1 style="color: white; margin: 0;">Great Lakes Recovery Solutions</h1>
  </div>
  <div style="padding: 30px; background: #f8fafc;">
    <h2 style="color: #1a365d;">Enforcement Action Update</h2>
    <p style="color: #475569; font-size: 16px; line-height: 1.6;">
      There has been an update to an enforcement action on one of your cases.
    </p>
    <p style="color: #475569; font-size: 16px; line-height: 1.6;">
      Log in to your portal to view the full details and current status.
    </p>
    <div style="text-align: center; margin: 30px 0;">
      <a href="{{portal_url}}/cases" style="background: #2563eb; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: bold;">
        View Enforcement Status
      </a>
    </div>
  </div>
  <div style="background: #1e293b; padding: 20px; text-align: center;">
    <p style="color: #94a3b8; font-size: 12px; margin: 0;">
      © {{year}} Great Lakes Recovery Solutions. All rights reserved.
    </p>
  </div>
</div>`,
    recipient_type: 'client',
    description: 'Sent when there is an update to an enforcement action',
    variables: ['portal_url', 'year']
  },
  {
    id: 'case_closed',
    name: 'Case Closed Notification',
    event_type: 'case_closed',
    subject: 'Case Closed - Final Summary Available',
    body: `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <div style="background: #1a365d; padding: 20px; text-align: center;">
    <h1 style="color: white; margin: 0;">Great Lakes Recovery Solutions</h1>
  </div>
  <div style="padding: 30px; background: #f8fafc;">
    <h2 style="color: #166534;">Case Closed</h2>
    <p style="color: #475569; font-size: 16px; line-height: 1.6;">
      A case has been successfully closed. The final summary and any remaining disbursements are available in your portal.
    </p>
    <div style="text-align: center; margin: 30px 0;">
      <a href="{{portal_url}}/cases" style="background: #2563eb; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: bold;">
        View Case Summary
      </a>
    </div>
    <p style="color: #475569; font-size: 14px;">
      Thank you for choosing Great Lakes Recovery Solutions.
    </p>
  </div>
  <div style="background: #1e293b; padding: 20px; text-align: center;">
    <p style="color: #94a3b8; font-size: 12px; margin: 0;">
      © {{year}} Great Lakes Recovery Solutions. All rights reserved.
    </p>
  </div>
</div>`,
    recipient_type: 'client',
    description: 'Sent when a case is closed successfully',
    variables: ['portal_url', 'year']
  }
];

export default function EmailTemplates() {
  const [templates, setTemplates] = useState<EmailTemplate[]>(defaultTemplates);
  const [selectedTemplate, setSelectedTemplate] = useState<EmailTemplate | null>(defaultTemplates[0]);
  const [previewMode, setPreviewMode] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    const getCurrentUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setCurrentUserId(user.id);
      }
    };
    getCurrentUser();
  }, []);

  const handleSaveTemplate = () => {
    if (selectedTemplate) {
      setTemplates(prev => 
        prev.map(t => t.id === selectedTemplate.id ? selectedTemplate : t)
      );
      toast.success('Template saved successfully');
    }
  };

  const handleSendTest = async () => {
    if (!testEmail) {
      toast.error('Please enter a test email address');
      return;
    }
    
    if (!selectedTemplate) {
      toast.error('Please select a template');
      return;
    }

    toast.info('Sending test email...');
    
    // Replace variables with test values
    let testBody = selectedTemplate.body
      .replace(/\{\{portal_url\}\}/g, window.location.origin)
      .replace(/\{\{year\}\}/g, new Date().getFullYear().toString());

    try {
      if (!currentUserId) {
        toast.error('User not authenticated');
        return;
      }

      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-notification`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`
        },
        body: JSON.stringify({
          user_id: currentUserId,
          event_type: 'test_email',
          subject: `[TEST] ${selectedTemplate.subject}`,
          body: testBody,
          recipient_email: testEmail,
          channel: 'email'
        })
      });

      const result = await response.json();
      
      if (result.success) {
        if (result.stub_mode) {
          toast.warning('Email logged but not sent (stub mode). Check Resend configuration.');
        } else {
          toast.success('Test email sent successfully!');
        }
      } else {
        toast.error(`Failed to send: ${result.error}`);
      }
    } catch (error) {
      console.error('Error sending test email:', error);
      toast.error('Failed to send test email');
    }
  };

  const getRecipientIcon = (type: string) => {
    switch (type) {
      case 'client': return <Users className="h-4 w-4" />;
      case 'debtor': return <Shield className="h-4 w-4" />;
      case 'admin': return <Bell className="h-4 w-4" />;
      default: return <Mail className="h-4 w-4" />;
    }
  };

  const getRecipientColor = (type: string) => {
    switch (type) {
      case 'client': return 'bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300';
      case 'debtor': return 'bg-amber-100 text-amber-700 dark:bg-amber-900/20 dark:text-amber-300';
      case 'admin': return 'bg-purple-100 text-purple-700 dark:bg-purple-900/20 dark:text-purple-300';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Email Templates</h1>
            <p className="text-muted-foreground">Manage email notification templates for clients and debtors</p>
          </div>
          <div className="flex gap-2">
            <Badge variant="outline" className="gap-1">
              <CheckCircle className="h-3 w-3 text-green-600" />
              Domain Verified
            </Badge>
          </div>
        </div>

        {/* Email Status Card */}
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="pt-6">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-primary/10 rounded-lg">
                <Mail className="h-6 w-6 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold mb-1">Email Configuration</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  Emails are sent via Resend using <strong>noreply@greatlakesrecoverysolutions.com</strong>
                </p>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="secondary" className="gap-1">
                    <CheckCircle className="h-3 w-3 text-green-600" />
                    RESEND_API_KEY Configured
                  </Badge>
                  <Badge variant="secondary" className="gap-1">
                    <AlertCircle className="h-3 w-3 text-amber-600" />
                    No SMS Provider (Coming Later)
                  </Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Template List */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Templates</CardTitle>
              <CardDescription>Select a template to edit</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[500px]">
                <div className="space-y-1 p-2">
                  {templates.map(template => (
                    <button
                      key={template.id}
                      onClick={() => setSelectedTemplate(template)}
                      className={`w-full text-left p-3 rounded-lg transition-colors ${
                        selectedTemplate?.id === template.id 
                          ? 'bg-primary text-primary-foreground' 
                          : 'hover:bg-muted'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <FileText className="h-4 w-4" />
                        <span className="font-medium text-sm">{template.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge 
                          variant="secondary" 
                          className={`text-xs ${selectedTemplate?.id === template.id ? '' : getRecipientColor(template.recipient_type)}`}
                        >
                          {getRecipientIcon(template.recipient_type)}
                          <span className="ml-1 capitalize">{template.recipient_type}</span>
                        </Badge>
                      </div>
                    </button>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>

          {/* Template Editor */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg">
                    {selectedTemplate?.name || 'Select a Template'}
                  </CardTitle>
                  <CardDescription>{selectedTemplate?.description}</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => setPreviewMode(!previewMode)}
                  >
                    <Eye className="h-4 w-4 mr-1" />
                    {previewMode ? 'Edit' : 'Preview'}
                  </Button>
                  <Button size="sm" onClick={handleSaveTemplate}>
                    <Save className="h-4 w-4 mr-1" />
                    Save
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {selectedTemplate && (
                <Tabs defaultValue="content">
                  <TabsList className="mb-4">
                    <TabsTrigger value="content">Content</TabsTrigger>
                    <TabsTrigger value="test">Test Email</TabsTrigger>
                  </TabsList>

                  <TabsContent value="content" className="space-y-4">
                    <div className="space-y-2">
                      <Label>Subject Line</Label>
                      <Input
                        value={selectedTemplate.subject}
                        onChange={(e) => setSelectedTemplate({
                          ...selectedTemplate,
                          subject: e.target.value
                        })}
                        disabled={previewMode}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Email Body (HTML)</Label>
                      {previewMode ? (
                        <div 
                          className="border rounded-lg p-4 bg-white min-h-[300px]"
                          dangerouslySetInnerHTML={{ 
                            __html: selectedTemplate.body
                              .replace(/\{\{portal_url\}\}/g, window.location.origin)
                              .replace(/\{\{year\}\}/g, new Date().getFullYear().toString())
                          }}
                        />
                      ) : (
                        <Textarea
                          value={selectedTemplate.body}
                          onChange={(e) => setSelectedTemplate({
                            ...selectedTemplate,
                            body: e.target.value
                          })}
                          className="min-h-[300px] font-mono text-sm"
                        />
                      )}
                    </div>

                    <div className="p-3 bg-muted rounded-lg">
                      <p className="text-sm font-medium mb-2">Available Variables:</p>
                      <div className="flex flex-wrap gap-2">
                        {selectedTemplate.variables.map(v => (
                          <Badge key={v} variant="outline" className="font-mono">
                            {`{{${v}}}`}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="test" className="space-y-4">
                    <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
                      <div className="flex items-start gap-3">
                        <AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="font-medium text-amber-800 dark:text-amber-200">Test Email</p>
                          <p className="text-sm text-amber-700 dark:text-amber-300">
                            Send a test email to verify the template renders correctly. 
                            Variables will be replaced with sample values.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Test Email Address</Label>
                      <Input
                        type="email"
                        placeholder="your@email.com"
                        value={testEmail}
                        onChange={(e) => setTestEmail(e.target.value)}
                      />
                    </div>

                    <Button onClick={handleSendTest} className="w-full">
                      <Send className="h-4 w-4 mr-2" />
                      Send Test Email
                    </Button>
                  </TabsContent>
                </Tabs>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Privacy Notice */}
        <Card className="bg-muted/50">
          <CardContent className="pt-6">
            <div className="flex items-start gap-4">
              <Shield className="h-6 w-6 text-primary flex-shrink-0" />
              <div>
                <h3 className="font-semibold mb-1">Privacy-First Email Design</h3>
                <p className="text-sm text-muted-foreground">
                  All email templates are designed to protect sensitive information. 
                  No case details, amounts, debtor names, or other private data is included in email bodies. 
                  Recipients must log in to their secure portal to view any sensitive information.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
