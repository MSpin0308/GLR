import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Save, Settings } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface NotarizationSettings {
  method: 'manual' | 'proof_api';
  proof_api_enabled: boolean;
  proof_api_key?: string;
}

export default function NotarizationSettings() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<NotarizationSettings>({
    method: 'manual',
    proof_api_enabled: false,
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .rpc('get_system_setting', { key: 'notarization_method' });

      if (error && error.code !== 'PGRST116') throw error;

      if (data) {
        setSettings(data as unknown as NotarizationSettings);
      }
    } catch (error: any) {
      console.error('Error fetching settings:', error);
      toast.error('Failed to load notarization settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .rpc('update_system_setting', {
          key: 'notarization_method',
          value: settings as unknown as any,
          user_id: user.id
        });

      if (error) throw error;

      toast.success('Notarization settings saved successfully');
    } catch (error: any) {
      console.error('Error saving settings:', error);
      toast.error(error.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const toggleMethod = (useProofApi: boolean) => {
    setSettings(prev => ({
      ...prev,
      method: useProofApi ? 'proof_api' : 'manual',
      proof_api_enabled: useProofApi,
    }));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-8">
        <div className="max-w-4xl mx-auto">
          <div className="text-center py-8">Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Notarization Settings</h1>
          <p className="text-muted-foreground">Configure notarization workflow method</p>
        </div>

        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Notarization Method
              </CardTitle>
              <CardDescription>
                Choose between manual notarization queue or automated Proof.com API integration
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Label htmlFor="manual-method" className="font-semibold">
                      Manual Notarization Queue
                    </Label>
                    {!settings.proof_api_enabled && (
                      <Badge variant="default">Active</Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Documents are routed to /admin/notarization-queue for staff to record notary details manually
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2">
                    <Label htmlFor="proof-api" className="font-semibold">
                      Proof.com API Integration
                    </Label>
                    {settings.proof_api_enabled && (
                      <Badge variant="default">Active</Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Automatically route documents to Proof.com for online notarization (requires API key)
                  </p>
                </div>
                <Switch
                  id="proof-api"
                  checked={settings.proof_api_enabled}
                  onCheckedChange={toggleMethod}
                />
              </div>

              {settings.proof_api_enabled && (
                <div className="p-4 border rounded-lg bg-muted/50 space-y-4">
                  <div>
                    <Label htmlFor="proof-api-key">Proof.com API Key</Label>
                    <Input
                      id="proof-api-key"
                      type="password"
                      placeholder="Enter your Proof.com API key"
                      value={settings.proof_api_key || ''}
                      onChange={(e) => setSettings(prev => ({
                        ...prev,
                        proof_api_key: e.target.value,
                      }))}
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      This key will be securely stored and used to authenticate with Proof.com API
                    </p>
                  </div>
                  <div className="bg-blue-50 dark:bg-blue-950 p-3 rounded text-sm">
                    <p className="font-semibold mb-1">Proof.com Integration Status:</p>
                    <p className="text-muted-foreground">
                      Edge function stub created. Once API key is configured, the system will route documents
                      to Proof.com instead of the manual queue.
                    </p>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-4 pt-4 border-t">
                <Button variant="outline" onClick={() => navigate("/admin")}>
                  Cancel
                </Button>
                <Button onClick={handleSave} disabled={saving}>
                  <Save className="h-4 w-4 mr-2" />
                  {saving ? 'Saving...' : 'Save Settings'}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Workflow Impact</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Manual Method</h4>
                <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                  <li>Documents are generated and held in "draft" status</li>
                  <li>Staff views pending items in /admin/notarization-queue</li>
                  <li>After physical notarization, staff records notary details</li>
                  <li>Documents move to "pending" status for filing</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold mb-2">Proof.com API Method</h4>
                <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                  <li>Documents are generated and automatically sent to Proof.com</li>
                  <li>Creditors receive email/SMS to complete online notarization</li>
                  <li>Once notarized online, webhook updates document status</li>
                  <li>Documents automatically move to "pending" status for filing</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
