import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ArchiveNotificationRequest {
  type: "warning" | "archived" | "reactivated" | "case_paused";
  organization_id?: string;
  client_name?: string;
  organization_name?: string;
  client_email: string;
  days_until_archive?: number;
  archived_reason?: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const body: ArchiveNotificationRequest = await req.json();

    console.log("Sending archive notification:", body);
    console.log("RESEND_API_KEY configured:", !!resendApiKey);

    // If no Resend key, log and return stub
    if (!resendApiKey) {
      console.log("RESEND_API_KEY not configured, running in stub mode");
      return new Response(
        JSON.stringify({ success: true, stub: true, message: "Email would be sent" }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    let subject = "";
    let html = "";

    switch (body.type) {
      case "warning":
        subject = "Your Great Lakes Recovery Solutions account will be archived soon";
        html = `
          <h1>Action Required: Your Account Will Be Archived</h1>
          <p>Hi ${body.client_name},</p>
          <p>We noticed you created an account with Great Lakes Recovery Solutions but haven't completed the process yet.</p>
          <p><strong>Your account will be archived in ${body.days_until_archive || 7} days</strong> if no action is taken.</p>
          <p>To keep your account active, simply log in and submit your first case or complete your pending onboarding steps.</p>
          <p><a href="https://greatlakesrecoverysolutions.com/auth" style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; margin: 16px 0;">Log In Now</a></p>
          <p>If you have any questions, please don't hesitate to contact us.</p>
          <p>Best regards,<br>The Great Lakes Recovery Solutions Team</p>
        `;
        break;

      case "archived":
        subject = "Your Great Lakes Recovery Solutions account has been archived";
        html = `
          <h1>Your Account Has Been Archived</h1>
          <p>Hi ${body.client_name},</p>
          <p>Your account with Great Lakes Recovery Solutions has been archived due to inactivity.</p>
          <p><strong>You're welcome to return anytime!</strong></p>
          <p>Simply log in to reactivate your account and pick up where you left off. All your information has been saved.</p>
          <p><a href="https://greatlakesrecoverysolutions.com/auth" style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; margin: 16px 0;">Reactivate My Account</a></p>
          <p>If you have any questions about our services, we're here to help.</p>
          <p>Best regards,<br>The Great Lakes Recovery Solutions Team</p>
        `;
        break;

      case "reactivated":
        subject = "Welcome back to Great Lakes Recovery Solutions!";
        html = `
          <h1>Welcome Back!</h1>
          <p>Hi ${body.client_name},</p>
          <p>Great news! Your account with Great Lakes Recovery Solutions has been reactivated.</p>
          <p>You can now log in and continue where you left off:</p>
          <ul>
            <li>Submit new cases for judgment recovery</li>
            <li>Complete any pending onboarding steps</li>
            <li>Track your existing cases</li>
          </ul>
          <p><a href="https://greatlakesrecoverysolutions.com/auth" style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; margin: 16px 0;">Log In Now</a></p>
          <p>We're excited to help you recover what you're owed!</p>
          <p>Best regards,<br>The Great Lakes Recovery Solutions Team</p>
        `;
        break;

      case "case_paused":
        const displayName = body.organization_name || body.client_name || "Valued Client";
        subject = "Action Required: Your Case Onboarding Has Been Paused";
        html = `
          <h1>Your Case Onboarding Has Been Paused</h1>
          <p>Hi ${displayName},</p>
          <p>We noticed that your case onboarding with Great Lakes Recovery Solutions has stalled and needs your attention.</p>
          <p>Your case has been placed on hold pending the completion of required steps such as contract signing, acknowledgment, or notarization.</p>
          <p><strong>To continue with your case recovery, please log in and complete the remaining steps.</strong></p>
          <p><a href="https://greatlakesrecoverysolutions.com/auth" style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; margin: 16px 0;">Complete Your Onboarding</a></p>
          <p>If you have any questions or need assistance, please don't hesitate to contact us.</p>
          <p>Best regards,<br>The Great Lakes Recovery Solutions Team</p>
        `;
        break;
    }

    // Use direct fetch to Resend API (same as working send-notification function)
    console.log("Sending email via Resend to:", body.client_email);
    
    const resendResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Great Lakes Recovery Solutions <noreply@greatlakesrecoverysolutions.com>',
        to: [body.client_email],
        subject,
        html,
      }),
    });

    const responseData = await resendResponse.json();
    console.log('Resend API response:', responseData);

    if (!resendResponse.ok) {
      console.error('Resend API error:', responseData);
      throw new Error(`Resend API error: ${responseData.message || JSON.stringify(responseData)}`);
    }

    console.log("Email sent successfully via Resend");

    // Log notification
    await supabase.from("notifications").insert({
      recipient_id: null,
      type: `archive_${body.type}`,
      title: subject,
      message: `Archive notification sent to ${body.client_name}`,
      metadata: { organization_id: body.organization_id, type: body.type },
      status: "sent",
    });

    return new Response(
      JSON.stringify({ success: true, emailId: responseData.id }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error: any) {
    console.error("Error sending archive notification:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
