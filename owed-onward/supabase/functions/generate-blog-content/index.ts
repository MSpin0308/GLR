import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { topic, keywords, tone = 'professional', length = 'medium' } = await req.json();
    
    if (!topic) {
      return new Response(
        JSON.stringify({ error: 'Topic is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    // Define length parameters
    const lengthMap = {
      short: '500-800 words',
      medium: '1000-1500 words',
      long: '2000-3000 words'
    };

    const wordCount = lengthMap[length as keyof typeof lengthMap] || lengthMap.medium;

    // System prompt for blog generation
    const systemPrompt = `You are an expert content writer specializing in legal services and judgment recovery. 
Your task is to write high-quality, SEO-optimized blog posts that are informative, engaging, and professional.

Guidelines:
- Write in a ${tone} tone
- Target length: ${wordCount}
- Use proper markdown formatting with headers (##, ###), lists, and emphasis
- Include practical examples and actionable advice
- Naturally incorporate the provided keywords for SEO
- Write in a way that builds trust and authority
- Avoid legal advice disclaimers in the content itself (assume that's handled separately)
- Use short paragraphs and bullet points for readability`;

    const userPrompt = `Write a comprehensive blog post about: ${topic}

${keywords && keywords.length > 0 ? `Keywords to naturally incorporate: ${keywords.join(', ')}` : ''}

Structure the blog post with:
1. An engaging introduction that hooks the reader
2. Clear section headers using ## and ###
3. Practical information and insights
4. Real-world examples where applicable
5. A strong conclusion with a call to action

Return ONLY the blog content in markdown format, without any title (that will be added separately).`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI API error:', response.status, errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Rate limit exceeded. Please try again in a moment.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: 'AI service credits exhausted. Please contact support.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      throw new Error(`AI API error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices[0].message.content;

    // Generate a suggested title and excerpt
    const metadataPrompt = `Based on this blog content, generate:
1. A compelling SEO-optimized title (max 60 characters)
2. A meta description (max 160 characters)
3. 5-7 relevant SEO keywords

Content preview:
${content.substring(0, 500)}...

Return as JSON with keys: title, description, keywords (array)`;

    const metadataResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'user', content: metadataPrompt }
        ],
        response_format: { type: "json_object" }
      }),
    });

    let metadata = { title: topic, description: '', keywords: keywords || [] };
    if (metadataResponse.ok) {
      const metadataData = await metadataResponse.json();
      const metadataContent = metadataData.choices[0].message.content;
      try {
        metadata = JSON.parse(metadataContent);
      } catch (e) {
        console.error('Failed to parse metadata JSON:', e);
      }
    }

    return new Response(
      JSON.stringify({ 
        content,
        suggestedTitle: metadata.title,
        suggestedDescription: metadata.description,
        suggestedKeywords: metadata.keywords
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in generate-blog-content:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
