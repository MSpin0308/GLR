import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "https://esm.sh/resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface NotificationRequest {
  case_id: string;
  comment_text: string;
  commenter_name: string;
  is_internal: boolean;
  commenter_is_staff: boolean;
}

serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { case_id, comment_text, commenter_name, is_internal, commenter_is_staff }: NotificationRequest = await req.json();

    console.log("Processing case notification:", { case_id, commenter_name, is_internal, commenter_is_staff });

    // Skip internal comments - they shouldn't notify clients
    if (is_internal) {
      console.log("Skipping notification for internal comment");
      return new Response(
        JSON.stringify({ success: true, skipped: true, reason: "internal_comment" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get case details with organization
    const { data: caseData, error: caseError } = await supabase
      .from("cases")
      .select(`
        case_number,
        debtor_name,
        organization_id,
        organizations!cases_organization_id_fkey (
          name,
          contact_email
        )
      `)
      .eq("id", case_id)
      .single();

    if (caseError || !caseData) {
      console.error("Failed to fetch case:", caseError);
      throw new Error("Case not found");
    }

    const organization = caseData.organizations as any;
    
    let recipientEmail: string | null = null;
    let recipientName: string | null = null;
    let subject: string;
    let bodyHtml: string;

    if (commenter_is_staff) {
      // Staff commented -> notify client
      recipientEmail = organization?.contact_email;
      recipientName = organization?.name;
      subject = `New message on your case ${caseData.case_number}`;
      bodyHtml = `
        <h1>New Message on Your Case</h1>
        <p>Hello ${recipientName},</p>
        <p>A staff member has left a new comment on case <strong>${caseData.case_number}</strong> (Debtor: ${caseData.debtor_name}).</p>
        <div style="background-color: #f5f5f5; padding: 16px; border-radius: 8px; margin: 16px 0;">
          <p style="margin: 0;"><strong>${commenter_name}:</strong></p>
          <p style="margin: 8px 0 0 0;">${comment_text}</p>
        </div>
        <p>Log in to your dashboard to view and respond to this message.</p>
        <p>Best regards,<br>Great Lakes Recovery Solutions</p>
      `;
    } else {
      // Client commented -> notify admin staff
      // Get admin email from system settings or use default
      const { data: adminUsers } = await supabase
        .from("user_roles")
        .select("user_id, profiles!inner(email, full_name)")
        .eq("role", "admin")
        .limit(3);

      if (adminUsers && adminUsers.length > 0) {
        // Send to first admin for now, could be expanded to send to all
        const admin = adminUsers[0] as any;
        recipientEmail = admin.profiles?.email;
        recipientName = admin.profiles?.full_name || "Admin";
      }
      
      subject = `Client message on case ${caseData.case_number}`;
      bodyHtml = `
        <h1>New Client Message</h1>
        <p>Hello ${recipientName},</p>
        <p>A client from <strong>${organization?.name}</strong> has left a comment on case <strong>${caseData.case_number}</strong>.</p>
        <div style="background-color: #f5f5f5; padding: 16px; border-radius: 8px; margin: 16px 0;">
          <p style="margin: 0;"><strong>${commenter_name}:</strong></p>
          <p style="margin: 8px 0 0 0;">${comment_text}</p>
        </div>
        <p>Log in to the admin dashboard to respond.</p>
        <p>Best regards,<br>System Notification</p>
      `;
    }

    if (!recipientEmail) {
      console.log("No recipient email found, skipping notification");
      return new Response(
        JSON.stringify({ success: true, skipped: true, reason: "no_recipient" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Sending email to:", recipientEmail);

    // Send the email
    const emailResponse = await resend.emails.send({
      from: "Great Lakes Recovery <notifications@greatlakesrecoverysolutions.com>",
      to: [recipientEmail],
      subject: subject,
      html: bodyHtml,
    });

    console.log("Email sent successfully:", emailResponse);

    // Log the notification
    await supabase.from("notifications").insert({
      user_id: null, // Will be matched by email
      title: subject,
      message: `New comment on case ${caseData.case_number}`,
      notification_type: "case_comment",
      entity_type: "case",
      entity_id: case_id,
    });

    return new Response(
      JSON.stringify({ success: true, email_sent: true, recipient: recipientEmail }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Error in send-case-notification:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
