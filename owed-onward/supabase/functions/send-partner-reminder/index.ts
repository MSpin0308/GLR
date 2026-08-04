import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface PartnerReminderRequest {
  organization_id: string;
  partner_name: string;
  partner_email: string;
  reminder_type: "account_activation" | "contract_pending" | "case_submission";
  referral_code?: string;
  invite_link?: string;
}

serve(async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { 
      organization_id, 
      partner_name, 
      partner_email, 
      reminder_type,
      referral_code,
      invite_link 
    }: PartnerReminderRequest = await req.json();

    if (!organization_id || !partner_email) {
      return new Response(
        JSON.stringify({ error: "Missing required fields: organization_id and partner_email" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    console.log(`Sending partner reminder email to ${partner_email} for organization ${organization_id}, type: ${reminder_type}`);

    // Determine email content based on reminder type
    let subject = "";
    let bodyContent = "";
    let ctaText = "";
    let ctaUrl = "";

    const origin = req.headers.get('origin') || req.headers.get('referer')?.split('/').slice(0, 3).join('/') || 'https://greatlakesrecovery.com';

    switch (reminder_type) {
      case "account_activation":
        subject = "Complete Your Partner Account Setup";
        ctaText = "Create Your Account";
        ctaUrl = invite_link || `${origin}/auth?org=${organization_id}`;
        bodyContent = `
          <p>Thank you for joining the Great Lakes Recovery Solutions Partner Program!</p>
          <p>We noticed you haven't completed your account setup yet. Creating your account will give you access to:</p>
          <ul style="color: #555; margin: 15px 0;">
            <li>Your personalized partner dashboard</li>
            <li>Case submission and tracking tools</li>
            <li>Commission tracking and payment history</li>
            <li>Marketing materials and resources</li>
            ${referral_code ? `<li>Your unique referral code: <strong>${referral_code}</strong></li>` : ''}
          </ul>
          <p>It only takes a few minutes to get started!</p>
        `;
        break;

      case "contract_pending":
        subject = "Action Needed: Sign Your Partner Agreement";
        ctaText = "Review & Sign Contract";
        ctaUrl = `${origin}/creditor`;
        bodyContent = `
          <p>Your partner account is almost ready!</p>
          <p>We just need you to review and sign the partner agreement to complete your onboarding. Once signed, you'll be able to:</p>
          <ul style="color: #555; margin: 15px 0;">
            <li>Start submitting cases immediately</li>
            <li>Access your referral dashboard</li>
            <li>Track commissions and payments</li>
            <li>Use your unique referral code${referral_code ? `: <strong>${referral_code}</strong>` : ''}</li>
          </ul>
          <p>The agreement outlines our partnership terms, commission structure, and how we'll work together to recover judgments.</p>
        `;
        break;

      case "case_submission":
        subject = "Ready to Submit Your First Case?";
        ctaText = "Submit a Case";
        ctaUrl = `${origin}/creditor/cases/new`;
        bodyContent = `
          <p>Welcome aboard! Your partner account is all set up and ready to go.</p>
          <p>We noticed you haven't submitted any cases yet. Here's how easy it is to get started:</p>
          <ol style="color: #555; margin: 15px 0;">
            <li>Log in to your partner dashboard</li>
            <li>Click "Submit New Case"</li>
            <li>Enter the judgment details</li>
            <li>Upload your supporting documents</li>
          </ol>
          <p>Remember, our contingency-based model means you only pay when we collect—there's no upfront cost to you or your clients.</p>
          ${referral_code ? `<p>Your referral code: <strong>${referral_code}</strong> - share it with colleagues to earn additional commissions!</p>` : ''}
        `;
        break;

      default:
        throw new Error(`Invalid reminder type: ${reminder_type}`);
    }

    const emailResponse = await resend.emails.send({
      from: "Great Lakes Recovery Solutions <noreply@greatlakesrecoverysolutions.com>",
      to: [partner_email],
      subject: subject,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #1e3a5f 0%, #2d5a87 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 24px;">Great Lakes Recovery Solutions</h1>
            <p style="color: #c9a227; margin: 5px 0 0 0; font-size: 14px;">Partner Program</p>
          </div>
          
          <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none;">
            <h2 style="color: #1e3a5f; margin-top: 0;">Hi ${partner_name || "Partner"},</h2>
            
            ${bodyContent}
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${ctaUrl}" 
                 style="background: #c9a227; color: #1e3a5f; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
                ${ctaText}
              </a>
            </div>
            
            <p>If you have any questions or need assistance, don't hesitate to reach out. We're here to help!</p>
            
            <p style="margin-bottom: 0;">Best regards,<br>
            <strong>The Great Lakes Recovery Partner Team</strong></p>
          </div>
          
          <div style="background: #f9fafb; padding: 20px; text-align: center; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
            <p style="margin: 0; font-size: 12px; color: #6b7280;">
              Great Lakes Recovery Solutions - Partner Program<br>
              Professional Judgment Enforcement Services<br>
              <a href="mailto:partners@greatlakesrecovery.com" style="color: #2563eb;">partners@greatlakesrecovery.com</a>
            </p>
          </div>
        </body>
        </html>
      `,
    });

    console.log("Partner reminder email sent successfully:", emailResponse);

    // Log the reminder in the database
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    await supabase.from("notifications").insert({
      recipient_id: null,
      type: "partner_reminder",
      title: `Partner reminder sent to ${partner_name}`,
      message: `${reminder_type} reminder email sent to ${partner_email}`,
      metadata: {
        organization_id,
        partner_email,
        reminder_type,
        sent_at: new Date().toISOString(),
      },
    });

    // Update reminder count in partner_invitations if this is an account_activation reminder
    if (reminder_type === "account_activation") {
      // Get current pending invitation and update reminder count
      const { data: pendingInvite } = await supabase
        .from("partner_invitations")
        .select("id, reminder_count")
        .eq("organization_id", organization_id)
        .eq("status", "pending")
        .order("created_at", { ascending: false })
        .limit(1)
        .single();

      if (pendingInvite) {
        await supabase
          .from("partner_invitations")
          .update({ 
            reminder_count: (pendingInvite.reminder_count || 0) + 1,
            last_reminder_sent_at: new Date().toISOString() 
          })
          .eq("id", pendingInvite.id);
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Partner reminder email sent to ${partner_email}`,
        reminder_type,
        email_response: emailResponse 
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error in send-partner-reminder function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
});
