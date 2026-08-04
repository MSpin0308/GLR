import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { RolodexOrganization, OrgType } from "@/types/rolodex_types_uuid";

interface UseRolodexSearchParams {
  query: string;
  orgType?: OrgType;
  state?: string;
  limit?: number;
}

export function useRolodexSearch({ query, orgType, state, limit = 20 }: UseRolodexSearchParams) {
  const [results, setResults] = useState<RolodexOrganization[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!query || query.length < 2) {
      setResults([]);
      return;
    }

    const searchOrgs = async () => {
      setLoading(true);
      try {
        // Step 1: Get jurisdiction IDs if filtering by state
        let jurisdictionIds: string[] | null = null;
        if (state) {
          const { data: jurIds } = await supabase
            .from("rolodex_jurisdictions")
            .select("id")
            .eq("state", state);

          if (!jurIds || jurIds.length === 0) {
            setResults([]);
            setLoading(false);
            return;
          }
          jurisdictionIds = jurIds.map((j) => j.id);
        }

        // Step 2: Get organizations (NO JOINS - polymorphic relationships)
        let baseQuery = supabase
          .from("rolodex_organizations")
          .select("*")
          .or(`legal_name.ilike.%${query}%,display_name.ilike.%${query}%`)
          .order("data_quality_score", { ascending: false })
          .limit(limit);

        if (orgType) {
          baseQuery = baseQuery.eq("org_type", orgType);
        }

        if (jurisdictionIds) {
          baseQuery = baseQuery.in("jurisdiction_id", jurisdictionIds);
        }

        const { data, error } = await baseQuery;
        if (error) throw error;

        let rows = data || [];
        if (rows.length === 0) {
          setResults([]);
          setLoading(false);
          return;
        }

        const orgIds = rows.map((o: any) => o.id);
        const jurisdictionIdsToFetch = rows.map((o: any) => o.jurisdiction_id).filter(Boolean);

        // Step 3: Fetch jurisdictions
        let jurisdictionMap: Record<string, any> = {};
        if (jurisdictionIdsToFetch.length > 0) {
          const { data: jurisdictions } = await supabase
            .from("rolodex_jurisdictions")
            .select("id, state, county, city")
            .in("id", jurisdictionIdsToFetch);
          (jurisdictions || []).forEach((j: any) => {
            jurisdictionMap[j.id] = j;
          });
        }

        // Step 4: Fetch contact methods
        const { data: contactMethods } = await supabase
          .from("rolodex_contact_methods")
          .select("id, owner_id, method_type, is_primary, value, address_line1, city, state, postal")
          .eq("owner_type", "organization")
          .in("owner_id", orgIds);

        const methodsByOrg: Record<string, any[]> = {};
        (contactMethods || []).forEach((cm: any) => {
          if (!methodsByOrg[cm.owner_id]) methodsByOrg[cm.owner_id] = [];
          methodsByOrg[cm.owner_id].push(cm);
        });

        // Step 5: Fetch tags
        const { data: tagLinks } = await supabase
          .from("rolodex_tag_links")
          .select("owner_id, tag_id")
          .eq("owner_type", "organization")
          .in("owner_id", orgIds);

        const tagIdsSet = new Set((tagLinks || []).map((tl: any) => tl.tag_id));
        const tagIds = Array.from(tagIdsSet);
        
        let tagLabels: Record<string, string> = {};
        if (tagIds.length > 0) {
          const { data: tagsData } = await supabase
            .from("rolodex_tags")
            .select("id, label")
            .in("id", tagIds);
          (tagsData || []).forEach((t: any) => {
            tagLabels[t.id] = t.label;
          });
        }

        const tagsByOrg: Record<string, string[]> = {};
        (tagLinks || []).forEach((tl: any) => {
          if (!tagsByOrg[tl.owner_id]) tagsByOrg[tl.owner_id] = [];
          const label = tagLabels[tl.tag_id];
          if (label) tagsByOrg[tl.owner_id].push(label);
        });

        // Step 6: Combine
        const resultsWithData = rows.map((org: any) => ({
          ...org,
          jurisdiction: jurisdictionMap[org.jurisdiction_id] || null,
          contact_methods: methodsByOrg[org.id] || [],
          tags: tagsByOrg[org.id] || [],
        }));
        
        setResults(resultsWithData);
      } catch (err) {
        console.error("Rolodex search error:", err);
        setResults([]);
      } finally {
        setLoading(false);
      }
    };

    const debounce = setTimeout(searchOrgs, 300);
    return () => clearTimeout(debounce);
  }, [query, orgType, state, limit]);

  return { results, loading };
}
