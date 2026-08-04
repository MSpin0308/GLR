import { useState, useEffect } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { DollarSign, Info } from "lucide-react";

interface ResearchCostPreviewProps {
  searchType: string;
  state?: string;
}

export function ResearchCostPreview({ searchType, state }: ResearchCostPreviewProps) {
  const [cost, setCost] = useState<{ actual: number; billed: number; recoverable: boolean } | null>(null);

  useEffect(() => {
    fetchCostEstimate();
  }, [searchType, state]);

  const fetchCostEstimate = async () => {
    const costName = getCostNameForSearch(searchType);
    
    const { data, error } = await supabase
      .from('cost_catalog')
      .select('*')
      .eq('name', costName)
      .single();

    if (error || !data) {
      setCost(null);
      return;
    }

    let amount = data.default_amount_cents;
    const overrides = data.jurisdiction_overrides as Record<string, any>;
    
    if (state && overrides && overrides[state]) {
      amount = typeof overrides[state] === 'object' 
        ? overrides[state].default || amount
        : overrides[state];
    }

    setCost({
      actual: amount / 100,
      billed: amount / 100, // Can be modified with markup
      recoverable: data.recoverable
    });
  };

  const getCostNameForSearch = (type: string): string => {
    switch (type.toLowerCase()) {
      case 'employment':
        return 'OSINT Employment Search';
      case 'address':
        return 'OSINT Address Search';
      case 'social media':
      case 'social':
        return 'OSINT Social Search';
      case 'accurint':
        return 'Accurint Lookup';
      case 'work number':
        return 'Work Number Lookup';
      case 'skip trace':
        return 'Skip Trace Basic';
      case 'court/sheriff':
        return 'Court/Sheriff Lookup';
      default:
        return 'OSINT Employment Search';
    }
  };

  if (!cost || cost.actual === 0) return null;

  return (
    <Alert className="bg-muted/50 border-muted">
      <Info className="h-4 w-4" />
      <AlertDescription className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <DollarSign className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm">
            Running this search costs <strong>${cost.actual.toFixed(2)}</strong>
          </span>
        </div>
        <Badge variant={cost.recoverable ? "default" : "secondary"}>
          {cost.recoverable ? "Recoverable from debtor" : "Non-recoverable"}
        </Badge>
      </AlertDescription>
    </Alert>
  );
}