import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.76.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface InvitationRequest {
  organization_id: string;
  partner_name: string;
  partner_email: string;
  referral_code?: string;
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

    const { 
      organization_id, 
      partner_name, 
      partner_email, 
      referral_code,
      invited_by 
    }: InvitationRequest = await req.json();

    console.log(`Processing partner invitation for organization: ${organization_id}`);

    if (!organization_id || !partner_email) {
      throw new Error('Missing required fields: organization_id and partner_email');
    }

    // Generate unique invitation token
    const invitationToken = crypto.randomUUID();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days expiry

    // Create invitation link
    const origin = req.headers.get('origin') || req.headers.get('referer')?.split('/').slice(0, 3).join('/') || 'https://greatlakesrecovery.com';
    const invitationLink = `${origin}/auth?partner_invite=${invitationToken}&org=${organization_id}`;

    console.log(`Generated invitation link: ${invitationLink}`);

    // Store invitation in partner_invitations table for tracking
    const { data: invitation, error: invitationError } = await supabaseAdmin
      .from('partner_invitations')
      .insert({
        organization_id,
        invitation_token: invitationToken,
        invited_by,
        expires_at: expiresAt.toISOString(),
        status: 'pending',
        metadata: {
          partner_name,
          partner_email,
          referral_code,
        }
      })
      .select()
      .single();

    if (invitationError) {
      console.error('Failed to store invitation:', invitationError);
      // Continue anyway - email is more important than tracking
    } else {
      console.log(`Stored invitation record: ${invitation?.id}`);
    }

    // Send actual email via Resend
    const resendKey = Deno.env.get('RESEND_API_KEY');
    let emailSent = false;
    let emailStatus = 'stub';

    if (resendKey) {
      try {
        console.log('Sending partner invitation email via Resend...');
        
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
    <p style="color: #c9a227; margin: 5px 0 0 0; font-size: 14px;">Partner Program</p>
  </div>
  
  <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px;">
    <h2 style="color: #1e3a5f; margin-top: 0;">Welcome to the Partner Program, ${partner_name}!</h2>
    
    <p>Your partner application has been approved! We're excited to have you join our network of trusted partners.</p>
    
    <p>Create your account now to access:</p>
    <ul style="color: #555;">
      <li>Submit and track judgment recovery cases</li>
      <li>Earn competitive commissions on referrals</li>
      <li>Access marketing materials and resources</li>
      <li>View real-time payment and commission reports</li>
    </ul>
    
    ${referral_code ? `
    <div style="background: #fff; border: 2px solid #c9a227; border-radius: 8px; padding: 15px; margin: 20px 0; text-align: center;">
      <p style="margin: 0; font-size: 14px; color: #666;">Your Referral Code</p>
      <p style="margin: 5px 0 0 0; font-size: 24px; font-weight: bold; color: #1e3a5f;">${referral_code}</p>
    </div>
    ` : ''}
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="${invitationLink}" style="background: #c9a227; color: #1e3a5f; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Create Your Account</a>
    </div>
    
    <p style="color: #666; font-size: 14px;">This invitation link will expire in 7 days. If you have any questions, please don't hesitate to contact our partner team.</p>
    
    <p style="color: #666; font-size: 14px;">If the button above doesn't work, copy and paste this link into your browser:</p>
    <p style="color: #1e3a5f; font-size: 12px; word-break: break-all;">${invitationLink}</p>
  </div>
  
  <div style="text-align: center; padding: 20px; color: #999; font-size: 12px;">
    <p>Great Lakes Recovery Solutions - Partner Program<br>
    Professional Judgment Recovery Services</p>
    <p><a href="mailto:partners@greatlakesrecovery.com" style="color: #2563eb;">partners@greatlakesrecovery.com</a></p>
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
            to: [partner_email],
            subject: 'Welcome to the Partner Program - Create Your Account',
            html: emailHtml,
          }),
        });

        const responseData = await resendResponse.json();
        console.log('Resend API response:', JSON.stringify(responseData));

        if (!resendResponse.ok) {
          console.error('Resend API error:', responseData);
          emailStatus = 'failed';
        } else {
          console.log('Partner invitation email sent successfully!');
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
        event_type: 'partner_invitation_sent',
        subject: 'Partner Invitation - Great Lakes Recovery Solutions',
        body: `Partner invitation sent to ${partner_name} (${partner_email})`,
        recipient_email: partner_email,
        channel: 'email',
        status: emailSent ? 'sent' : 'sent_stub',
        sent_at: emailSent ? new Date().toISOString() : null,
        metadata: {
          organization_id,
          invitation_token: invitationToken,
          invitation_link: invitationLink,
          referral_code,
          email_status: emailStatus,
          expires_at: expiresAt.toISOString(),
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
        action: 'partner_invitation_sent',
        entity_type: 'organizations',
        entity_id: organization_id,
        new_values: {
          invitation_link: invitationLink,
          email_sent: emailSent,
          email_status: emailStatus,
          expires_at: expiresAt.toISOString(),
        },
      });

    console.log(`Partner invitation process complete. Email sent: ${emailSent}`);

    return new Response(
      JSON.stringify({
        success: true,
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
    console.error('Error sending partner invitation:', error);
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
