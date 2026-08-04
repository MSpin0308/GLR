import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.76.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface InvitationRequest {
  lead_id: string;
  invited_by: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    const { lead_id, invited_by }: InvitationRequest = await req.json();

    console.log(`Processing invitation for lead: ${lead_id}`);

    // Fetch lead details
    const { data: lead, error: leadError } = await supabaseAdmin
      .from('leads')
      .select('*')
      .eq('id', lead_id)
      .single();

    if (leadError || !lead) {
      console.error('Lead fetch error:', leadError);
      throw new Error('Lead not found');
    }

    console.log(`Found lead: ${lead.full_name} (${lead.email})`);

    // Generate unique invitation token
    const invitationToken = crypto.randomUUID();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days expiry

    // Create invitation record
    const { data: invitation, error: invitationError } = await supabaseAdmin
      .from('lead_invitations')
      .insert({
        lead_id,
        invitation_token: invitationToken,
        invited_by,
        expires_at: expiresAt.toISOString(),
        status: 'pending',
        metadata: {
          lead_data: {
            full_name: lead.full_name,
            email: lead.email,
            phone: lead.phone,
            state: lead.state,
          }
        }
      })
      .select()
      .single();

    if (invitationError) {
      console.error('Invitation creation error:', invitationError);
      throw invitationError;
    }

    console.log(`Created invitation: ${invitation.id}`);

    // Create invitation link - use the request origin to construct proper URL
    const origin = req.headers.get('origin') || req.headers.get('referer')?.split('/').slice(0, 3).join('/') || 'https://lovableproject.com';
    const invitationLink = `${origin}/auth?invitation=${invitationToken}`;

    console.log(`Invitation link: ${invitationLink}`);

    // Send actual email via Resend
    const resendKey = Deno.env.get('RESEND_API_KEY');
    let emailSent = false;
    let emailStatus = 'stub';

    if (resendKey) {
      try {
        console.log('Sending invitation email via Resend...');
        
        const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #1e3a5f 0%, #2d5a87 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
    <h1 style="color: white; margin: 0; font-size: 24px;">Great Lakes Recovery Solutions</h1>
  </div>
  
  <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px;">
    <h2 style="color: #1e3a5f; margin-top: 0;">Welcome, ${lead.full_name}!</h2>
    
    <p>Thank you for your interest in our judgment recovery services. We've reviewed your inquiry and would like to invite you to create an account to get started.</p>
    
    <p>With your account, you'll be able to:</p>
    <ul style="color: #555;">
      <li>Submit case details and supporting documents</li>
      <li>Track the progress of your cases in real-time</li>
      <li>Communicate directly with our team</li>
      <li>View financial summaries and payment distributions</li>
    </ul>
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="${invitationLink}" style="background: #c9a227; color: #1e3a5f; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Create Your Account</a>
    </div>
    
    <p style="color: #666; font-size: 14px;">This invitation link will expire in 7 days. If you have any questions, please don't hesitate to contact us.</p>
    
    <p style="color: #666; font-size: 14px;">If the button above doesn't work, copy and paste this link into your browser:</p>
    <p style="color: #1e3a5f; font-size: 12px; word-break: break-all;">${invitationLink}</p>
  </div>
  
  <div style="text-align: center; padding: 20px; color: #999; font-size: 12px;">
    <p>Great Lakes Recovery Solutions<br>
    Professional Judgment Recovery Services</p>
    <p>This email was sent because you submitted an inquiry on our website.</p>
  </div>
</body>
</html>
        `;

        const resendResponse = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: 'Great Lakes Recovery Solutions <noreply@greatlakesrecoverysolutions.com>',
            to: [lead.email],
            subject: 'You\'re Invited to Create Your Account - Great Lakes Recovery Solutions',
            html: emailHtml,
          }),
        });

        const responseData = await resendResponse.json();
        console.log('Resend API response:', JSON.stringify(responseData));

        if (!resendResponse.ok) {
          console.error('Resend API error:', responseData);
          emailStatus = 'failed';
        } else {
          console.log('Email sent successfully!');
          emailSent = true;
          emailStatus = 'sent';
        }
      } catch (emailError) {
        console.error('Email sending error:', emailError);
        emailStatus = 'failed';
      }
    } else {
      console.log('RESEND_API_KEY not configured - email not sent');
      emailStatus = 'no_api_key';
    }

    // Create notification record for tracking
    const { error: notificationError } = await supabaseAdmin
      .from('notifications')
      .insert({
        user_id: invited_by,
        event_type: 'lead_invitation_sent',
        subject: 'Invitation to Join - Great Lakes Recovery Solutions',
        body: `Invitation sent to ${lead.full_name} (${lead.email})`,
        recipient_email: lead.email,
        channel: 'email',
        status: emailSent ? 'sent' : 'sent_stub',
        sent_at: emailSent ? new Date().toISOString() : null,
        metadata: {
          lead_id,
          invitation_id: invitation.id,
          invitation_token: invitationToken,
          invitation_link: invitationLink,
          email_status: emailStatus,
        },
      });

    if (notificationError) {
      console.error('Notification record error:', notificationError);
    }

    // Log to audit
    await supabaseAdmin
      .from('audit_log')
      .insert({
        user_id: invited_by,
        action: 'lead_invitation_sent',
        entity_type: 'leads',
        entity_id: lead_id,
        new_values: {
          invitation_id: invitation.id,
          invitation_link: invitationLink,
          email_sent: emailSent,
          email_status: emailStatus,
        },
      });

    console.log(`Invitation process complete. Email sent: ${emailSent}`);

    return new Response(
      JSON.stringify({
        success: true,
        invitation_id: invitation.id,
        invitation_link: invitationLink,
        expires_at: expiresAt.toISOString(),
        email_sent: emailSent,
        email_status: emailStatus,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error sending invitation:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});