import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { toast } from "sonner";
import { MergeIcon, Loader2, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface BatchConsolidationProps {
  batchId: string;
  caseIds: string[];
  onConsolidated?: () => void;
}

export function BatchConsolidation({ batchId, caseIds, onConsolidated }: BatchConsolidationProps) {
  const [consolidating, setConsolidating] = useState(false);

  const handleConsolidate = async () => {
    setConsolidating(true);
    try {
      // Call the consolidate function
      const { error } = await supabase.rpc('consolidate_batch_contracts', {
        p_batch_id: batchId
      });

      if (error) throw error;

      toast.success("Batch contracts consolidated into one master contract!");
      onConsolidated?.();
    } catch (error: any) {
      console.error('Consolidation error:', error);
      toast.error(error.message || "Failed to consolidate contracts");
    } finally {
      setConsolidating(false);
    }
  };

  return (
    <Card className="border-orange-200 bg-orange-50/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MergeIcon className="h-5 w-5 text-orange-600" />
          Batch Contract Consolidation
        </CardTitle>
        <CardDescription>
          Merge {caseIds.length} individual contracts into one master contract
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            This will delete the {caseIds.length} individual contracts and create one master contract
            covering all cases in this batch. This action cannot be undone.
          </AlertDescription>
        </Alert>

        <div className="space-y-2">
          <p className="text-sm font-medium">Cases to consolidate:</p>
          <p className="text-sm text-muted-foreground">{caseIds.length} cases</p>
        </div>

        <Button 
          onClick={handleConsolidate} 
          disabled={consolidating}
          className="w-full"
        >
          {consolidating ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Consolidating...
            </>
          ) : (
            <>
              <MergeIcon className="mr-2 h-4 w-4" />
              Consolidate into Master Contract
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
