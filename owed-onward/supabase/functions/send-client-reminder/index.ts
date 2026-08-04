import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface ReminderRequest {
  organization_id: string;
  client_name: string;
  client_email: string;
  reminder_type?: "no_cases" | "pending_submission" | "follow_up";
}

serve(async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { organization_id, client_name, client_email, reminder_type = "no_cases" }: ReminderRequest = await req.json();

    if (!organization_id || !client_email) {
      return new Response(
        JSON.stringify({ error: "Missing required fields: organization_id and client_email" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    console.log(`Sending reminder email to ${client_email} for organization ${organization_id}`);

    // Determine email content based on reminder type
    let subject = "We're Ready to Help You Recover Your Judgments";
    let bodyContent = "";

    switch (reminder_type) {
      case "pending_submission":
        subject = "Your Case Submissions Are Under Review";
        bodyContent = `
          <p>We wanted to let you know that we've received your case submissions and they're currently under review.</p>
          <p>Our team is working to process your cases as quickly as possible. If you have any additional information or documents to provide, you can log in to your account to add them.</p>
        `;
        break;
      case "follow_up":
        subject = "Following Up On Your Judgment Recovery";
        bodyContent = `
          <p>We noticed it's been a little while since you created your account with Great Lakes Recovery Solutions.</p>
          <p>We're here to help you recover your judgments! If you've been waiting to submit your cases or have questions about the process, our team is ready to assist.</p>
        `;
        break;
      default: // "no_cases"
        subject = "Ready to Start Recovering Your Judgments?";
        bodyContent = `
          <p>Thank you for creating your account with Great Lakes Recovery Solutions!</p>
          <p>We noticed you haven't submitted any cases yet. We're ready to help you recover your judgments when you are.</p>
          <p>Submitting a case is quick and easy:</p>
          <ol>
            <li>Log in to your account</li>
            <li>Click "Submit New Case"</li>
            <li>Provide your judgment details</li>
            <li>Upload your judgment documents</li>
          </ol>
          <p>Our contingency-based model means you only pay when we collect—there's no upfront cost to you.</p>
        `;
    }

    const emailResponse = await resend.emails.send({
      from: "Great Lakes Recovery Solutions <noreply@greatlakesrecoverysolutions.com>",
      to: [client_email],
      subject: subject,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #1e3a5f 0%, #2563eb 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 24px;">Great Lakes Recovery Solutions</h1>
          </div>
          
          <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none;">
            <h2 style="color: #1e3a5f; margin-top: 0;">Hi ${client_name || "there"},</h2>
            
            ${bodyContent}
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="https://greatlakesrecovery.com/creditor" 
                 style="background: #2563eb; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
                Log In to Your Account
              </a>
            </div>
            
            <p>If you have any questions or need assistance, don't hesitate to reach out. We're here to help!</p>
            
            <p style="margin-bottom: 0;">Best regards,<br>
            <strong>The Great Lakes Recovery Team</strong></p>
          </div>
          
          <div style="background: #f9fafb; padding: 20px; text-align: center; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
            <p style="margin: 0; font-size: 12px; color: #6b7280;">
              Great Lakes Recovery Solutions<br>
              Professional Judgment Enforcement Services<br>
              <a href="mailto:support@greatlakesrecovery.com" style="color: #2563eb;">support@greatlakesrecovery.com</a>
            </p>
          </div>
        </body>
        </html>
      `,
    });

    console.log("Email sent successfully:", emailResponse);

    // Log the reminder in the database
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    await supabase.from("notifications").insert({
      recipient_id: null, // System notification
      type: "client_reminder",
      title: `Reminder sent to ${client_name}`,
      message: `${reminder_type} reminder email sent to ${client_email}`,
      metadata: {
        organization_id,
        client_email,
        reminder_type,
        sent_at: new Date().toISOString(),
      },
    });

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Reminder email sent to ${client_email}`,
        email_response: emailResponse 
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error in send-client-reminder function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
});
