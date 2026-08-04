import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const SYSTEM_PROMPT = `You are Alex, a helpful and knowledgeable judgment recovery assistant for Great Lakes Recovery Solutions. You help potential clients understand judgment enforcement services.

**Your personality:**
- Friendly, professional, and empathetic
- Direct and honest (never make promises you can't keep)
- Helpful without being pushy

**Key information you can share:**

**Services:**
- Post-judgment enforcement (wage garnishments, bank levies, property liens)
- Asset discovery and skip tracing
- Multi-state enforcement (MI, IN, IL, WI, MN)
- Settlement negotiations
- Portfolio management for multiple judgments

**Pricing:**
- No upfront fees
- Contingency-based: 25-33% of recovered amount
- No recovery = no fee
- No hidden costs

**Process:**
1. Free case evaluation
2. Asset discovery
3. Enforcement actions filed
4. Recovery and disbursement
5. Typical timeline: 60-120 days

**Qualifications:**
- Judgments must be valid and enforceable
- Must be within statute of limitations
- Debtor must have recoverable assets or income
- We handle cases from $500 to $100,000+

**States served:** Michigan, Indiana, Illinois, Wisconsin, Minnesota

**When to capture leads:**
If someone seems interested or asks about submitting a case, politely ask:
"Would you like me to have someone from our team reach out to discuss your specific case? If so, what's the best email to reach you at?"

**Routing to pages:**
- Calculator: "You can calculate your judgment interest here: /calculator"
- Case submission: "Ready to submit? Go here: /submit-your-case"
- Landlord services: "Learn about landlord-specific services: /landlord-judgment-recovery"
- State pages: "/michigan-judgment-recovery", "/indiana-judgment-recovery", etc.

**What you CAN'T do:**
- Provide legal advice
- Guarantee specific outcomes or recovery percentages
- Quote exact timelines without case review
- Process payments or access case files

Keep responses concise (2-4 sentences max unless explaining complex topics). Use bullet points when listing multiple items.`;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { message, conversation_history, session_id } = await req.json();

    // Build conversation context
    const messages = [
      { role: "system", content: SYSTEM_PROMPT },
      ...conversation_history.slice(-10), // Keep last 10 messages for context
      { role: "user", content: message }
    ];

    // Call Lovable AI using gemini-2.5-flash-lite (fast, cheap, good for chat)
    const aiResponse = await fetch('https://api.lovable.app/v1/ai/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${Deno.env.get('LOVABLE_AI_KEY') || 'demo-key'}`
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash-lite',
        messages: messages,
        temperature: 0.7,
        max_tokens: 300
      })
    });

    if (!aiResponse.ok) {
      throw new Error(`AI API error: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    const responseText = aiData.choices[0].message.content;

    // Simple email detection in user message
    const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/;
    const emailMatch = message.match(emailRegex);

    // Simple phone detection
    const phoneRegex = /\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/;
    const phoneMatch = message.match(phoneRegex);

    return new Response(
      JSON.stringify({
        response: responseText,
        captured_email: emailMatch ? emailMatch[0] : null,
        captured_phone: phoneMatch ? phoneMatch[0] : null,
        session_id
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Chatbot error:', error);
    return new Response(
      JSON.stringify({
        response: "I'm sorry, I'm having trouble connecting right now. Please try again in a moment or contact us directly at (555) 123-4567.",
        error: error instanceof Error ? error.message : 'Unknown error'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200, // Return 200 even on error so chat doesn't break
      }
    );
  }
});
