import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

/**
 * Enhancement #3: Build relationship graph from intelligence leads
 */
function buildRelationshipGraph(leads: any[], caseData: any) {
  const graph: {
    nodes: Array<{ id: string; name: string; type: string; relationship?: string }>;
    edges: Array<{ from: string; to: string; relationship: string }>;
    insights: string[];
  } = {
    nodes: [{ id: 'debtor', name: caseData.debtor_name, type: 'debtor' }],
    edges: [],
    insights: []
  };

  const addedNodes = new Set(['debtor']);

  // Process relative/associate leads
  const relativeLeads = leads.filter(l => ['relative', 'associate', 'family'].includes(l.lead_type));
  for (const lead of relativeLeads) {
    const data = lead.data as any;
    const name = data?.name || data?.relative_name;
    const relationship = data?.relationship || 'unknown';
    
    if (name && !addedNodes.has(name.toLowerCase())) {
      const nodeId = `rel_${graph.nodes.length}`;
      graph.nodes.push({ id: nodeId, name, type: 'relative', relationship });
      graph.edges.push({ from: 'debtor', to: nodeId, relationship });
      addedNodes.add(name.toLowerCase());

      // Check for spouse
      if (relationship.toLowerCase().includes('spouse') || relationship.toLowerCase().includes('wife') || relationship.toLowerCase().includes('husband')) {
        graph.insights.push(`Spouse identified: ${name} - may have jointly owned property`);
      }

      // Check for shared address
      if (data?.address && caseData.debtor_address_line1) {
        if (data.address.toLowerCase().includes(caseData.debtor_address_line1.toLowerCase().substring(0, 20))) {
          graph.insights.push(`${name} shares address with debtor - possible roommate or family member`);
        }
      }
    }
  }

  // Process employment leads for co-workers or business partners
  const employmentLeads = leads.filter(l => l.lead_type === 'employment');
  for (const lead of employmentLeads) {
    const data = lead.data as any;
    if (data?.employer_name && !addedNodes.has(data.employer_name.toLowerCase())) {
      const nodeId = `emp_${graph.nodes.length}`;
      graph.nodes.push({ id: nodeId, name: data.employer_name, type: 'employer' });
      graph.edges.push({ from: 'debtor', to: nodeId, relationship: 'employed_by' });
      addedNodes.add(data.employer_name.toLowerCase());
    }
  }

  // Process business/corporate leads for co-officers
  const businessLeads = leads.filter(l => ['business', 'corporate_officer', 'registered_agent'].includes(l.lead_type));
  for (const lead of businessLeads) {
    const data = lead.data as any;
    
    // Add business entity
    if (data?.business_name && !addedNodes.has(data.business_name.toLowerCase())) {
      const nodeId = `biz_${graph.nodes.length}`;
      graph.nodes.push({ id: nodeId, name: data.business_name, type: 'business' });
      graph.edges.push({ from: 'debtor', to: nodeId, relationship: data?.role || 'affiliated_with' });
      addedNodes.add(data.business_name.toLowerCase());
      
      graph.insights.push(`Business affiliation: ${data.business_name} - potential business assets`);
    }

    // Add co-officers
    if (data?.other_officers && Array.isArray(data.other_officers)) {
      for (const officer of data.other_officers) {
        const officerName = officer.name || officer;
        if (officerName && !addedNodes.has(officerName.toLowerCase())) {
          const nodeId = `off_${graph.nodes.length}`;
          graph.nodes.push({ id: nodeId, name: officerName, type: 'co_officer' });
          graph.edges.push({ from: 'debtor', to: nodeId, relationship: 'co_officer' });
          addedNodes.add(officerName.toLowerCase());
          
          graph.insights.push(`Co-officer: ${officerName} - may have knowledge of business assets`);
        }
      }
    }
  }

  // Process property leads for co-owners
  const propertyLeads = leads.filter(l => l.lead_type === 'property');
  for (const lead of propertyLeads) {
    const data = lead.data as any;
    if (data?.co_owners && Array.isArray(data.co_owners)) {
      for (const coOwner of data.co_owners) {
        const ownerName = coOwner.name || coOwner;
        if (ownerName && !addedNodes.has(ownerName.toLowerCase())) {
          const nodeId = `own_${graph.nodes.length}`;
          graph.nodes.push({ id: nodeId, name: ownerName, type: 'co_owner' });
          graph.edges.push({ from: 'debtor', to: nodeId, relationship: 'co_owns_property' });
          addedNodes.add(ownerName.toLowerCase());
          
          graph.insights.push(`Property co-owner: ${ownerName} at ${data.address || 'unknown address'}`);
        }
      }
    }
  }

  // Identify hidden asset opportunities from graph
  const spouseNodes = graph.nodes.filter(n => n.relationship?.toLowerCase().includes('spouse'));
  if (spouseNodes.length > 0) {
    graph.insights.push('Spousal property may be relevant for liens - check property records under spouse name');
  }

  const businessNodes = graph.nodes.filter(n => n.type === 'business');
  if (businessNodes.length > 1) {
    graph.insights.push('Multiple business affiliations detected - possible asset shielding');
  }

  return graph;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { case_id, user_id } = await req.json();
    
    if (!case_id) {
      throw new Error('case_id is required');
    }

    console.log(`Starting intelligence analysis for case: ${case_id}`);

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get case and profile info
    const { data: caseData, error: caseError } = await supabase
      .from('cases')
      .select('*, debtor_profiles(*)')
      .eq('id', case_id)
      .single();

    if (caseError) {
      console.error('Failed to fetch case:', caseError);
      throw new Error(`Failed to fetch case: ${caseError.message}`);
    }

    // Get all leads for this case
    const { data: leads, error: leadsError } = await supabase
      .from('debtor_intelligence_leads')
      .select('*')
      .eq('case_id', case_id)
      .order('created_at', { ascending: false });

    if (leadsError) {
      console.error('Failed to fetch leads:', leadsError);
      throw new Error(`Failed to fetch leads: ${leadsError.message}`);
    }

    if (!leads || leads.length === 0) {
      console.log('No leads to analyze for case:', case_id);
      return new Response(
        JSON.stringify({ success: true, message: 'No leads to analyze. Run some searches first.' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const debtor = caseData.debtor_name;
    const knownAddress = `${caseData.debtor_address_line1 || ''}, ${caseData.debtor_city || ''}, ${caseData.debtor_state || ''}`.trim();
    const profile = caseData.debtor_profiles;

    // Enhancement #3: Build relationship graph
    const relationshipGraph = buildRelationshipGraph(leads, caseData);
    console.log(`Built relationship graph: ${relationshipGraph.nodes.length} nodes, ${relationshipGraph.insights.length} insights`);

    // Group leads by type
    const employmentLeads = leads.filter(l => l.lead_type === 'employment');
    const addressLeads = leads.filter(l => l.lead_type === 'address');

    console.log(`Analyzing ${leads.length} total leads: ${employmentLeads.length} employment, ${addressLeads.length} address`);

    // Analyze employment leads
    if (employmentLeads.length > 0) {
      const employmentPrompt = `Analyze these employment leads for "${debtor}":

${employmentLeads.map((l, i) => `
${i + 1}. ID: ${l.id}
   Employer: ${(l.data as any)?.employer_name || 'Unknown'}
   Source: ${l.source}
   Current confidence: ${l.confidence_score}
   ${(l.data as any)?.job_title ? `Job Title: ${(l.data as any).job_title}` : ''}
   ${(l.data as any)?.reasoning ? `Notes: ${(l.data as any).reasoning}` : ''}
`).join('\n')}

Context:
- Debtor: ${debtor}
- Known address: ${knownAddress}
- Spouse: ${profile?.spouse_name || 'Unknown'}
- Known employer (from client): ${profile?.employer_name || 'None provided'}

Cross-check these leads:
1. **Merge duplicates**: Different spellings/formats of same employer
2. **Detect conflicts**: Timeline overlaps, contradictory info
3. **Suggest verification**: High confidence leads should be marked as 'suggested' (NOT 'verified' - only humans can verify)
4. **Lower confidence**: Single source, far from known address, timeline issues
5. **Rank by final confidence**

Return JSON array (one entry per lead):
[
  {
    "lead_id": "uuid from above",
    "adjusted_confidence": 0.0-1.0,
    "status": "suggested/pending/conflicted/duplicate",
    "reasoning": "why confidence changed",
    "duplicate_of": "lead_id if this is a duplicate or null",
    "rank": 1
  }
]

IMPORTANT: Use 'suggested' for high-confidence leads (confidence >= 0.7), 'pending' for medium confidence, 'conflicted' for contradictory data, 'duplicate' for duplicates. NEVER use 'verified' - only humans can verify leads.`;

      try {
        const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${Deno.env.get('LOVABLE_API_KEY')}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'google/gemini-2.5-flash',
            messages: [
              { role: 'system', content: 'You are an expert at analyzing and ranking intelligence leads. Return only valid JSON array.' },
              { role: 'user', content: employmentPrompt }
            ],
            temperature: 0.3,
          }),
        });

        const aiData = await aiResponse.json();
        const content = aiData.choices[0]?.message?.content;

        if (content) {
          try {
            let cleanContent = content.trim();
            if (cleanContent.startsWith('```json')) cleanContent = cleanContent.slice(7);
            if (cleanContent.startsWith('```')) cleanContent = cleanContent.slice(3);
            if (cleanContent.endsWith('```')) cleanContent = cleanContent.slice(0, -3);
            
            const analysis = JSON.parse(cleanContent.trim());
            
            for (const result of analysis) {
              const lead = employmentLeads.find(l => l.id === result.lead_id);
              if (!lead) continue;

              const updates: any = {
                confidence_score: result.adjusted_confidence,
                status: result.status,
              };

              if (result.reasoning && lead.data) {
                updates.data = {
                  ...(lead.data as object),
                  ai_analysis: result.reasoning,
                  rank: result.rank,
                };
              }

              if (result.duplicate_of) {
                updates.status = 'duplicate';
                updates.data = {
                  ...(updates.data || lead.data),
                  duplicate_of: result.duplicate_of,
                };
              }

              await supabase
                .from('debtor_intelligence_leads')
                .update(updates)
                .eq('id', result.lead_id);
            }
          } catch (e) {
            console.error('Failed to parse employment analysis:', e);
          }
        }
      } catch (error) {
        console.error('Employment analysis failed:', error);
      }
    }

    // Analyze address leads
    if (addressLeads.length > 0) {
      const addressPrompt = `Analyze these address leads for "${debtor}":

${addressLeads.map((l, i) => `
${i + 1}. ID: ${l.id}
   Address: ${(l.data as any)?.address || 'Unknown'}
   Type: ${(l.data as any)?.address_type || 'Unknown'}
   Source: ${l.source}
   Current confidence: ${l.confidence_score}
   ${(l.data as any)?.reasoning ? `Notes: ${(l.data as any).reasoning}` : ''}
`).join('\n')}

Context:
- Known address: ${knownAddress}
- Spouse: ${profile?.spouse_name || 'Unknown'}

Cross-check these addresses:
1. **Merge duplicates**: Same address, different formats
2. **Timeline plausibility**: Does address history make sense?
3. **Proximity to known**: How close to last known address?
4. **Recency indicators**: Which is most likely CURRENT address?
5. **Rank by final confidence**

Return JSON array (one entry per lead):
[
  {
    "lead_id": "uuid from above",
    "adjusted_confidence": 0.0-1.0,
    "status": "suggested/pending/conflicted/duplicate",
    "is_current": true/false,
    "reasoning": "why confidence changed",
    "duplicate_of": "lead_id if duplicate or null",
    "rank": 1
  }
]

IMPORTANT: NEVER use 'verified' - only humans can verify leads.`;

      try {
        const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${Deno.env.get('LOVABLE_API_KEY')}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'google/gemini-2.5-flash',
            messages: [
              { role: 'system', content: 'You are an expert at analyzing address intelligence. Return only valid JSON array.' },
              { role: 'user', content: addressPrompt }
            ],
            temperature: 0.3,
          }),
        });

        const aiData = await aiResponse.json();
        const content = aiData.choices[0]?.message?.content;

        if (content) {
          try {
            let cleanContent = content.trim();
            if (cleanContent.startsWith('```json')) cleanContent = cleanContent.slice(7);
            if (cleanContent.startsWith('```')) cleanContent = cleanContent.slice(3);
            if (cleanContent.endsWith('```')) cleanContent = cleanContent.slice(0, -3);
            
            const analysis = JSON.parse(cleanContent.trim());
            
            for (const result of analysis) {
              const lead = addressLeads.find(l => l.id === result.lead_id);
              if (!lead) continue;

              const updates: any = {
                confidence_score: result.adjusted_confidence,
                status: result.status,
              };

              if (lead.data) {
                updates.data = {
                  ...(lead.data as object),
                  ai_analysis: result.reasoning,
                  is_current: result.is_current,
                  rank: result.rank,
                };
              }

              if (result.duplicate_of) {
                updates.status = 'duplicate';
                updates.data = {
                  ...(updates.data || lead.data),
                  duplicate_of: result.duplicate_of,
                };
              }

              await supabase
                .from('debtor_intelligence_leads')
                .update(updates)
                .eq('id', result.lead_id);
            }
          } catch (e) {
            console.error('Failed to parse address analysis:', e);
          }
        }
      } catch (error) {
        console.error('Address analysis failed:', error);
      }
    }

    // Store relationship graph in verification scores
    const { data: existingScore } = await supabase
      .from('debtor_verification_scores')
      .select('scoring_breakdown')
      .eq('case_id', case_id)
      .maybeSingle();

    if (existingScore) {
      await supabase
        .from('debtor_verification_scores')
        .update({
          scoring_breakdown: {
            ...(existingScore.scoring_breakdown || {}),
            relationship_graph: relationshipGraph
          }
        })
        .eq('case_id', case_id);
    }

    // Check for "ready for enforcement" status - only human-verified leads count
    const { data: updatedLeads } = await supabase
      .from('debtor_intelligence_leads')
      .select('*')
      .eq('case_id', case_id);

    const topEmployer = updatedLeads?.find(l => 
      l.lead_type === 'employment' && 
      l.confidence_score >= 0.85 && 
      l.status === 'verified' &&
      l.reviewed_by !== null
    );
    const topAddress = updatedLeads?.find(l => 
      l.lead_type === 'address' && 
      l.confidence_score >= 0.85 && 
      l.status === 'verified' &&
      l.reviewed_by !== null
    );

    if (topEmployer) {
      await supabase.from('debtor_alerts').insert({
        case_id,
        alert_type: 'enforcement_ready',
        alert_message: `High-confidence employer found: ${(topEmployer.data as any)?.employer_name} (${Math.round(topEmployer.confidence_score * 100)}% confidence). Ready for wage garnishment.`,
        status: 'unread',
      });
    }

    if (topAddress) {
      await supabase.from('debtor_alerts').insert({
        case_id,
        alert_type: 'enforcement_ready',
        alert_message: `High-confidence current address verified: ${(topAddress.data as any)?.address} (${Math.round(topAddress.confidence_score * 100)}% confidence). Ready for service.`,
        status: 'unread',
      });
    }

    // Log the analysis
    await supabase.from('debtor_research_log').insert({
      case_id,
      research_type: 'intelligence_analysis',
      performed_by: user_id || null,
      cost_dollars: 0,
      results_summary: `Analyzed ${leads.length} leads. Built relationship graph with ${relationshipGraph.nodes.length} nodes and ${relationshipGraph.insights.length} insights. Ready for enforcement: ${!!(topEmployer || topAddress)}`,
    });

    await supabase
      .from('case_activities')
      .insert({
        case_id,
        activity_type: 'research',
        description: `AI Intelligence Analysis: Cross-referenced ${leads.length} leads, built relationship graph${relationshipGraph.insights.length > 0 ? ` (${relationshipGraph.insights.length} insights)` : ''}${topEmployer || topAddress ? ' - Ready for enforcement' : ''}`,
        performed_by: user_id || null,
        internal_only: false,
      });

    console.log(`Intelligence analysis complete for case ${case_id}.`);

    return new Response(
      JSON.stringify({ 
        success: true,
        analyzed: leads.length,
        employment_leads: employmentLeads.length,
        address_leads: addressLeads.length,
        relationship_graph: relationshipGraph,
        ready_for_enforcement: !!(topEmployer || topAddress),
        top_employer: topEmployer ? (topEmployer.data as any)?.employer_name : null,
        top_address: topAddress ? (topAddress.data as any)?.address : null
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in intelligence-analyzer:', error);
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
