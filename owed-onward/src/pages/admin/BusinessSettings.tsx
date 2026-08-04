import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Loader2, Building2, Save } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Info } from "lucide-react";

export default function BusinessSettings() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({
    business_name: "",
    business_address: "",
    business_phone: "",
    business_email: "",
  });

  useEffect(() => {
    checkAuth();
    loadSettings();
  }, []);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      navigate("/auth");
      return;
    }

    // Check admin role — fetch profile and roles separately (joins not supported)
    const { data: roleData } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", session.user.id)
      .single();

    const hasAdminRole = roleData?.role === "admin";

    if (!hasAdminRole) {
      // Also check profile.role as fallback
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", session.user.id)
        .single();
      if (profile?.role !== "admin") {
        navigate("/unauthorized");
      }
    }
  };

  const loadSettings = async () => {
    try {
      const { data, error } = await supabase
        .from("system_settings")
        .select("setting_key, setting_value")
        .in("setting_key", [
          "business_name",
          "business_address",
          "business_phone",
          "business_email",
        ]);

      if (error) throw error;

      const loadedSettings: any = {
        business_name: "",
        business_address: "",
        business_phone: "",
        business_email: "",
      };

      data?.forEach((setting) => {
        loadedSettings[setting.setting_key] = setting.setting_value;
      });

      setSettings(loadedSettings);
    } catch (error: any) {
      console.error("Error loading settings:", error);
      toast.error("Failed to load business settings");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Update each setting
      for (const [key, value] of Object.entries(settings)) {
        const { error } = await supabase
          .from("system_settings")
          .upsert({
            setting_key: key,
            setting_value: JSON.stringify(value),
            updated_by: user.id,
            updated_at: new Date().toISOString(),
          }, {
            onConflict: "setting_key",
          });

        if (error) throw error;
      }

      toast.success("Business settings saved successfully");
    } catch (error: any) {
      console.error("Error saving settings:", error);
      toast.error("Failed to save business settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Building2 className="h-8 w-8" />
          Business Settings
        </h1>
        <p className="text-muted-foreground">
          Configure your company information for document generation and contracts
        </p>
      </div>

      <Alert className="mb-6">
        <Info className="h-4 w-4" />
        <AlertDescription>
          These settings are used in all generated documents. The{" "}
          <code className="bg-muted px-1 py-0.5 rounded">
            {"{{assignee_company_name}}"}
          </code>{" "}
          and related merge fields will use these values in contracts and letters.
        </AlertDescription>
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle>Company Information</CardTitle>
          <CardDescription>
            Update your business details for legal documents and communications
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="business_name">Business Name</Label>
            <Input
              id="business_name"
              value={settings.business_name}
              onChange={(e) =>
                setSettings({ ...settings, business_name: e.target.value })
              }
              placeholder="Great Lakes Recovery Solutions"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="business_address">Business Address</Label>
            <Input
              id="business_address"
              value={settings.business_address}
              onChange={(e) =>
                setSettings({ ...settings, business_address: e.target.value })
              }
              placeholder="123 Main St, City, State ZIP"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="business_phone">Business Phone</Label>
            <Input
              id="business_phone"
              value={settings.business_phone}
              onChange={(e) =>
                setSettings({ ...settings, business_phone: e.target.value })
              }
              placeholder="(555) 123-4567"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="business_email">Business Email</Label>
            <Input
              id="business_email"
              type="email"
              value={settings.business_email}
              onChange={(e) =>
                setSettings({ ...settings, business_email: e.target.value })
              }
              placeholder="contact@greatlakesrecovery.com"
            />
          </div>

          <div className="flex gap-2 pt-4">
            <Button onClick={handleSave} disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Save Settings
                </>
              )}
            </Button>
            <Button variant="outline" onClick={() => navigate("/admin")}>
              Back to Dashboard
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Available Merge Fields</CardTitle>
          <CardDescription>
            Use these fields in your document templates
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3 text-sm font-mono">
            <div className="p-2 bg-muted rounded">
              {"{{assignee_company_name}}"}
            </div>
            <div className="p-2 bg-muted rounded">{"{{assignee_address}}"}</div>
            <div className="p-2 bg-muted rounded">{"{{assignee_phone}}"}</div>
            <div className="p-2 bg-muted rounded">{"{{assignee_email}}"}</div>
            <div className="p-2 bg-muted/50 rounded text-muted-foreground">
              {"{{creditor_company_name}}"} <span className="text-xs">(original judgment holder)</span>
            </div>
            <div className="p-2 bg-muted/50 rounded text-muted-foreground">
              {"{{creditor_company_address}}"} <span className="text-xs">(original judgment holder)</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
    </DashboardLayout>
  );
}
