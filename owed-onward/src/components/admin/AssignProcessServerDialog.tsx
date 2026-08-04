import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { RolodexAutocomplete } from "@/components/rolodex/RolodexAutocomplete";
import type { RolodexOrganization } from "@/types/rolodex_types_uuid";

type AssignProcessServerDialogProps = {
  documentId: string;
  defaultState?: string;
  trigger?: React.ReactNode;
  onAssigned?: () => void;
};

export function AssignProcessServerDialog({
  documentId,
  defaultState,
  trigger,
  onAssigned,
}: AssignProcessServerDialogProps) {
  const [open, setOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [selectedServer, setSelectedServer] = React.useState<RolodexOrganization | null>(null);
  const [instructions, setInstructions] = React.useState("");

  async function linkServerToDocument(docId: string, orgId: string) {
    const { error } = await supabase.from("rolodex_org_roles").insert({
      organization_id: orgId,
      related_type: "document",
      related_id: docId,
      role: "served_by",
      valid_from: new Date().toISOString().slice(0, 10),
    });
    if (error) throw error;
  }

  async function handleAssign() {
    if (!selectedServer) {
      toast.error("Select a process server.");
      return;
    }
    setSaving(true);
    try {
      // Link process server to document
      await linkServerToDocument(documentId, selectedServer.id);

      toast.success("Process server assigned.");
      setOpen(false);
      setSelectedServer(null);
      setInstructions("");
      onAssigned?.();
    } catch (e: any) {
      toast.error(e.message || "Failed to assign process server.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? (
        <DialogTrigger asChild>{trigger}</DialogTrigger>
      ) : (
        <DialogTrigger asChild>
          <Button variant="outline">
            <UserPlus className="h-4 w-4 mr-2" />
            Assign Process Server
          </Button>
        </DialogTrigger>
      )}

      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Assign Process Server</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label>Process Server</Label>
            <RolodexAutocomplete
              type="process_server"
              state={defaultState}
              placeholder="Search process servers…"
              onSelect={(org) => {
                setSelectedServer(org);
                toast.success(`Selected: ${org.display_name || org.legal_name}`);
              }}
              onCreateNew={(name) => toast.message(`Use Rolodex Quick Add for "${name}".`)}
              showTags
            />
          </div>

          <div>
            <Label>Special Instructions (optional)</Label>
            <Input
              placeholder="Gate code, best times, PO guidance, etc."
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAssign} disabled={saving || !selectedServer}>
              {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Assign
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
