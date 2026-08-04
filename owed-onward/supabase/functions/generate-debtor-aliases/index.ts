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
    const { case_id, debtor_name, is_business = false } = await req.json();
    
    if (!case_id || !debtor_name) {
      throw new Error('case_id and debtor_name are required');
    }

    console.log(`Generating aliases for: ${debtor_name} (Business: ${is_business})`);

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Build AI prompt based on debtor type
    const prompt = is_business 
      ? `Generate 8-12 common business name variations for "${debtor_name}".

Business name variations should include:
1. DBA variations (e.g., "ABC Corp" → "ABC Corporation", "ABC Company")
2. Legal suffixes (LLC, Inc., Corp, Co., Ltd, Limited, LLP, PLLC)
3. Common abbreviations (Company → Co., Incorporated → Inc.)
4. With/without "The" prefix
5. Ampersand variations (& vs. "and")
6. Former business names (if common pattern suggests it)
7. Misspellings or common variations

Return ONLY a JSON array of strings, no explanation:
["variation1", "variation2", ...]`
      : `Generate 10-15 name variations for "${debtor_name}" to help with public records searches.

For individuals, include:
1. Full name variations (John Michael Smith → John M Smith, J Michael Smith, J M Smith)
2. Common nicknames (William → Bill, Will, Billy, Liam; Robert → Rob, Bob, Bobby)
3. Middle name handling (with/without, initial only)
4. Initials (J. Smith, J.M. Smith)
5. Name order variations (Smith, John; Smith John; John Smith)
6. Hyphenated name variations (if applicable)
7. Maiden name patterns (if female name, try both married/maiden formats)
8. Common misspellings or alternate spellings

Return ONLY a JSON array of strings, no explanation:
["variation1", "variation2", ...]`;

    // Call Lovable AI to generate aliases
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
            content: 'You are an expert at generating name variations for skip-tracing and public records searches. Return ONLY valid JSON arrays.' 
          },
          { role: 'user', content: prompt }
        ],
        temperature: 0.5,
      }),
    });

    const aiData = await aiResponse.json();
    const content = aiData.choices[0]?.message?.content;
    
    if (!content) {
      throw new Error('No response from AI');
    }

    // Parse AI response
    let aliases: string[] = [];
    try {
      let cleanContent = content.trim();
      if (cleanContent.startsWith('```json')) cleanContent = cleanContent.slice(7);
      if (cleanContent.startsWith('```')) cleanContent = cleanContent.slice(3);
      if (cleanContent.endsWith('```')) cleanContent = cleanContent.slice(0, -3);
      
      aliases = JSON.parse(cleanContent.trim());
      
      // Validate and clean aliases
      aliases = aliases
        .filter((a: any) => typeof a === 'string' && a.trim().length > 0)
        .map((a: string) => a.trim())
        .filter((a: string, idx: number, arr: string[]) => arr.indexOf(a) === idx); // Remove duplicates
      
      console.log(`Generated ${aliases.length} unique aliases`);
    } catch (e) {
      console.error('Failed to parse AI response:', e, 'Content:', content);
      throw new Error('Failed to parse alias list from AI');
    }

    // Store aliases in debtor_profiles table
    const { data: existingProfile } = await supabase
      .from('debtor_profiles')
      .select('id, aliases')
      .eq('case_id', case_id)
      .maybeSingle();

    if (existingProfile) {
      // Update existing profile with new aliases
      const currentAliases = existingProfile.aliases || [];
      const mergedAliases = Array.from(new Set([...currentAliases, ...aliases]));
      
      const { error: updateError } = await supabase
        .from('debtor_profiles')
        .update({ 
          aliases: mergedAliases,
          updated_at: new Date().toISOString()
        })
        .eq('id', existingProfile.id);

      if (updateError) {
        console.error('Failed to update profile:', updateError);
        throw updateError;
      }

      console.log(`Updated profile with ${mergedAliases.length} total aliases`);
    } else {
      // Create new profile with aliases
      const { error: insertError } = await supabase
        .from('debtor_profiles')
        .insert({
          case_id,
          aliases,
        });

      if (insertError) {
        console.error('Failed to create profile:', insertError);
        throw insertError;
      }

      console.log(`Created new profile with ${aliases.length} aliases`);
    }

    // Log activity
    await supabase
      .from('case_activities')
      .insert({
        case_id,
        activity_type: 'research',
        description: `Generated ${aliases.length} name variations for ${is_business ? 'business' : 'debtor'} searches`,
        internal_only: true,
      });

    return new Response(
      JSON.stringify({ 
        success: true, 
        aliases_generated: aliases.length,
        aliases: aliases,
        debtor_type: is_business ? 'business' : 'individual'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in generate-debtor-aliases:', error);
    return new Response(
      JSON.stringify({ 
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
        details: 'Check edge function logs for more information'
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
