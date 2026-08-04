import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { case_id, image_url, image_base64 } = await req.json();
    
    if (!case_id) {
      throw new Error('case_id is required');
    }

    if (!image_url && !image_base64) {
      throw new Error('Either image_url or image_base64 is required');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get case info
    const { data: caseData, error: caseError } = await supabase
      .from('cases')
      .select('debtor_name, debtor_city, debtor_state, judgment_state')
      .eq('id', case_id)
      .single();

    if (caseError) throw caseError;

    const debtor = caseData.debtor_name;
    const city = caseData.debtor_city;
    const state = caseData.debtor_state || caseData.judgment_state;

    console.log(`Analyzing photo for case: ${case_id}, Debtor: ${debtor}`);

    // Prepare image for AI analysis
    let imageContent;
    if (image_base64) {
      imageContent = {
        type: "image_url",
        image_url: {
          url: `data:image/jpeg;base64,${image_base64}`
        }
      };
    } else {
      imageContent = {
        type: "image_url",
        image_url: {
          url: image_url
        }
      };
    }

    // Use Lovable AI vision to analyze photo
    const aiPrompt = `Analyze this photo to extract intelligence that could help locate a person (${debtor}) or their assets:

1. **Text Extraction (OCR):**
   - Business names visible on signs, uniforms, vehicles
   - Street signs or addresses
   - License plate numbers (partial is fine)
   - Any text on documents, badges, name tags

2. **Visual Identification:**
   - Company logos or branding (on uniforms, vehicles, buildings)
   - Workplace uniforms (identify industry: medical, retail, restaurant, construction, etc.)
   - Business types (storefront, office building, warehouse, etc.)

3. **Location Clues:**
   - Recognizable landmarks or buildings
   - Geographic features (if identifiable)
   - City/state if visible on signs

4. **Asset Clues:**
   - Vehicles (make, model, approximate year if visible)
   - Property (residential vs commercial)
   - Any high-value items

Context: Looking for employment, address, or asset leads for ${debtor} in ${city}, ${state}.

Return JSON:
{
  "text_found": ["list of readable text"],
  "businesses_identified": ["company names or types"],
  "uniforms_or_logos": ["descriptions"],
  "location_clues": ["landmarks, street names, or geographic hints"],
  "vehicles": ["vehicle descriptions"],
  "other_observations": ["anything else relevant"],
  "confidence": 0.0-1.0,
  "suggested_leads": [
    {
      "lead_type": "employment/address/asset",
      "description": "what this suggests",
      "confidence": 0.0-1.0
    }
  ]
}`;

    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${Deno.env.get('LOVABLE_API_KEY')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { 
            role: 'system', 
            content: 'You are an expert at analyzing photos for investigative purposes. Extract all useful intelligence. Return only valid JSON.' 
          },
          { 
            role: 'user', 
            content: [
              { type: "text", text: aiPrompt },
              imageContent
            ]
          }
        ],
        temperature: 0.3,
      }),
    });

    if (!aiResponse.ok) {
      throw new Error(`AI analysis failed: ${aiResponse.status} ${await aiResponse.text()}`);
    }

    const aiData = await aiResponse.json();
    const content = aiData.choices[0]?.message?.content;

    if (!content) {
      throw new Error('No analysis returned from AI');
    }

    let analysis;
    try {
      analysis = JSON.parse(content);
    } catch (e) {
      console.error('Failed to parse AI response:', e);
      throw new Error('Invalid AI response format');
    }

    // Save photo analysis as a lead
    const { error: photoLeadError } = await supabase
      .from('debtor_intelligence_leads')
      .insert({
        case_id,
        lead_type: 'photo_analysis',
        source: 'ai_photo_analysis',
        source_url: image_url || 'uploaded_image',
        confidence_score: analysis.confidence || 0.5,
        status: 'pending',
        data: {
          text_found: analysis.text_found,
          businesses_identified: analysis.businesses_identified,
          uniforms_or_logos: analysis.uniforms_or_logos,
          location_clues: analysis.location_clues,
          vehicles: analysis.vehicles,
          other_observations: analysis.other_observations,
        },
      });

    if (photoLeadError) {
      console.error('Failed to save photo lead:', photoLeadError);
    }

    // Create specific leads from suggestions
    for (const suggestion of analysis.suggested_leads || []) {
      await supabase.from('debtor_intelligence_leads').insert({
        case_id,
        lead_type: suggestion.lead_type,
        source: 'ai_photo_extraction',
        source_url: image_url || 'uploaded_image',
        confidence_score: suggestion.confidence,
        status: suggestion.confidence >= 0.85 ? 'verified' : 'pending',
        data: {
          description: suggestion.description,
          extracted_from: 'photo_analysis',
        },
      });
    }

    // Log research cost (no external API cost, just AI usage)
    const { error: logError } = await supabase
      .from('debtor_research_log')
      .insert({
        case_id,
        research_type: 'osint_photo_analysis',
        performed_by: (await supabase.auth.getUser()).data.user?.id || '00000000-0000-0000-0000-000000000000',
        cost_dollars: 0.02,
        billable_to: 'client',
        billed_amount: 5.00,
        results_summary: `Photo analysis completed: ${analysis.suggested_leads?.length || 0} leads generated`,
        search_params: { debtor, case_id },
      });

    if (logError) {
      console.error('Failed to log research:', logError);
    }

    console.log(`Photo analysis complete. Generated ${analysis.suggested_leads?.length || 0} leads.`);

    return new Response(
      JSON.stringify({ 
        success: true,
        analysis,
        leads_generated: analysis.suggested_leads?.length || 0
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in osint-photo-analysis:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
