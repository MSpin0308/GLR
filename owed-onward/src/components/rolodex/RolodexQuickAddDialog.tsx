import * as React from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { RolodexOrganization, OrgType } from "@/types/rolodex_types_uuid";

interface RolodexQuickAddDialogProps {
  defaultName?: string;
  defaultType?: OrgType;
  lockType?: boolean; // When true, the type selector will be disabled
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onCreated: (org: RolodexOrganization) => void;
}

export function RolodexQuickAddDialog({
  defaultName = "",
  defaultType = "employer",
  lockType = false,
  trigger,
  open: controlledOpen,
  onOpenChange,
  onCreated,
}: RolodexQuickAddDialogProps) {
  const [internalOpen, setInternalOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  // Support both controlled and uncontrolled modes
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled ? (onOpenChange || (() => {})) : setInternalOpen;

  const [legalName, setLegalName] = React.useState(defaultName);
  const [orgType, setOrgType] = React.useState<OrgType>(defaultType);
  const [address, setAddress] = React.useState({ line1: "", city: "", state: "", postal: "" });
  const [phone, setPhone] = React.useState("");

  React.useEffect(() => {
    setLegalName(defaultName);
  }, [defaultName]);

  React.useEffect(() => {
    setOrgType(defaultType);
  }, [defaultType]);

  const handleSave = async () => {
    if (!legalName.trim()) {
      toast.error("Organization name is required.");
      return;
    }

    setSaving(true);
    try {
      // Create jurisdiction if state provided
      let jurisdictionId: string | null = null;
      if (address.state) {
        const { data: jur, error: jurErr } = await supabase
          .from("rolodex_jurisdictions")
          .upsert({ state: address.state, city: address.city || null }, { onConflict: "state,city" })
          .select()
          .single();

        if (jurErr) throw jurErr;
        jurisdictionId = jur.id;
      }

      // Create organization
      const { data: org, error: orgErr } = await supabase
        .from("rolodex_organizations")
        .insert({
          legal_name: legalName,
          display_name: legalName,
          org_type: orgType,
          jurisdiction_id: jurisdictionId,
          data_quality_score: 50,
        })
        .select()
        .single();

      if (orgErr) throw orgErr;

      // Create primary address if provided
      if (address.line1) {
        await supabase.from("rolodex_contact_methods").insert({
          owner_type: "organization",
          owner_id: org.id,
          method_type: "address",
          address_line1: address.line1,
          city: address.city || null,
          state: address.state || null,
          postal: address.postal || null,
          is_primary: true,
          last_verified_at: new Date().toISOString(),
          verification_source: "Manual entry",
        });
      }

      // Create primary phone if provided
      if (phone) {
        await supabase.from("rolodex_contact_methods").insert({
          owner_type: "organization",
          owner_id: org.id,
          method_type: "phone",
          value: phone,
          is_primary: true,
          last_verified_at: new Date().toISOString(),
          verification_source: "Manual entry",
        });
      }

      toast.success("Organization created.");
      onCreated(org as RolodexOrganization);
      setOpen(false);

      // Reset form
      setLegalName("");
      setOrgType("employer");
      setAddress({ line1: "", city: "", state: "", postal: "" });
      setPhone("");
    } catch (e: any) {
      toast.error(e.message || "Failed to create organization.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Quick Add Organization</DialogTitle>
          <DialogDescription>Create a new organization to link to this case.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label>Organization Name *</Label>
            <Input value={legalName} onChange={(e) => setLegalName(e.target.value)} />
          </div>

          <div>
            <Label>Type *</Label>
            {lockType ? (
              <Input value={orgType.charAt(0).toUpperCase() + orgType.slice(1).replace('_', ' ')} disabled className="bg-muted" />
            ) : (
              <Select value={orgType} onValueChange={(v) => setOrgType(v as OrgType)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="employer">Employer</SelectItem>
                  <SelectItem value="bank">Bank</SelectItem>
                  <SelectItem value="court">Court</SelectItem>
                  <SelectItem value="sheriff">Sheriff</SelectItem>
                  <SelectItem value="process_server">Process Server</SelectItem>
                  <SelectItem value="agency">Agency</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="space-y-2">
            <Label>Address (optional)</Label>
            <Input
              placeholder="Street address"
              value={address.line1}
              onChange={(e) => setAddress({ ...address, line1: e.target.value })}
            />
            <div className="grid grid-cols-3 gap-2">
              <Input
                placeholder="City"
                value={address.city}
                onChange={(e) => setAddress({ ...address, city: e.target.value })}
              />
              <Input
                placeholder="State"
                value={address.state}
                onChange={(e) => setAddress({ ...address, state: e.target.value })}
              />
              <Input
                placeholder="ZIP"
                value={address.postal}
                onChange={(e) => setAddress({ ...address, postal: e.target.value })}
              />
            </div>
          </div>

          <div>
            <Label>Phone (optional)</Label>
            <Input
              placeholder="(555) 555-5555"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Create
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
