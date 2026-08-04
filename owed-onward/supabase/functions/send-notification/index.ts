import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.76.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface NotificationRequest {
  user_id?: string;  // Optional - may not have user for lead/invitation emails
  event_type: string;
  subject: string;
  body: string;
  recipient_email?: string;
  recipient_phone?: string;
  channel?: 'email' | 'sms' | 'both';
  metadata?: Record<string, any>;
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

    const notificationData: NotificationRequest = await req.json();

    console.log('Processing notification:', notificationData.event_type);
    console.log('Recipient email:', notificationData.recipient_email);

    // Check if real email/SMS providers are configured
    const resendKey = Deno.env.get('RESEND_API_KEY');
    const twilioSid = Deno.env.get('TWILIO_ACCOUNT_SID');
    
    console.log('RESEND_API_KEY configured:', !!resendKey);
    console.log('TWILIO_ACCOUNT_SID configured:', !!twilioSid);
    
    const stubMode = !resendKey && !twilioSid;

    // Build notification record - user_id is optional for lead/invitation emails
    const notificationRecord: Record<string, any> = {
      event_type: notificationData.event_type,
      subject: notificationData.subject,
      body: notificationData.body,
      recipient_email: notificationData.recipient_email,
      recipient_phone: notificationData.recipient_phone,
      channel: notificationData.channel || 'email',
      status: 'pending',
      metadata: notificationData.metadata,
    };
    
    // Only include user_id if provided
    if (notificationData.user_id) {
      notificationRecord.user_id = notificationData.user_id;
    }

    // Create notification record
    const { data: notification, error: insertError } = await supabaseAdmin
      .from('notifications')
      .insert(notificationRecord)
      .select()
      .single();

    if (insertError) {
      console.error('Error inserting notification:', insertError);
      throw insertError;
    }

    let status = 'sent_stub';
    let errorMessage = null;

    // In stub mode, just mark as sent_stub
    if (stubMode) {
      console.log('Running in STUB MODE - no actual email/SMS sent');
      console.log('To enable real emails, ensure RESEND_API_KEY is set in secrets');
      status = 'sent_stub';
    } else {
      // Send email via Resend
      if (resendKey && notificationData.recipient_email) {
        try {
          console.log('Sending email via Resend to:', notificationData.recipient_email);
          
          const resendResponse = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${resendKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: 'Great Lakes Recovery Solutions <noreply@greatlakesrecoverysolutions.com>',
              to: [notificationData.recipient_email],
              subject: notificationData.subject,
              html: notificationData.body,
            }),
          });

          const responseData = await resendResponse.json();
          console.log('Resend API response:', responseData);

          if (!resendResponse.ok) {
            throw new Error(`Resend API error: ${responseData.message || JSON.stringify(responseData)}`);
          }

          console.log('Email sent successfully via Resend');
          status = 'sent';
        } catch (emailError: any) {
          console.error('Resend error:', emailError);
          errorMessage = emailError.message;
          status = 'failed';
        }
      } else if (!notificationData.recipient_email) {
        console.log('No recipient email provided, marking as sent_stub');
        status = 'sent_stub';
      } else {
        console.log('No email provider configured, marking as sent_stub');
        status = 'sent_stub';
      }
    }

    // Update notification status
    const { error: updateError } = await supabaseAdmin
      .from('notifications')
      .update({
        status,
        sent_at: status === 'sent' ? new Date().toISOString() : null,
        error_message: errorMessage,
      })
      .eq('id', notification.id);

    if (updateError) {
      console.error('Error updating notification status:', updateError);
    }

    console.log(`Notification ${notification.id} processed with status: ${status}`);

    return new Response(
      JSON.stringify({
        success: true,
        notification_id: notification.id,
        status,
        stub_mode: stubMode,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error sending notification:', error);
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
