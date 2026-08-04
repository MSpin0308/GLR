import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { UserPlus } from "lucide-react";
import { useOrganizationRole } from "@/hooks/useOrganizationRole";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";

export default function InviteTeamMember() {
  const navigate = useNavigate();
  const { canManageTeam, loading: roleLoading } = useOrganizationRole();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"member" | "admin">("member");

  // Redirect if user doesn't have permission
  useEffect(() => {
    if (!roleLoading && !canManageTeam) {
      toast.error("You don't have permission to invite team members");
      navigate("/creditor/organization");
    }
  }, [canManageTeam, roleLoading, navigate]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error("Not authenticated");
        return;
      }

      // Get user's organization
      const { data: orgMember } = await supabase
        .from("organization_members")
        .select("organization_id, role")
        .eq("user_id", user.id)
        .single();

      if (!orgMember) {
        toast.error("No organization found");
        return;
      }

      // Check if user is owner or admin
      if (!["owner", "admin"].includes(orgMember.role)) {
        toast.error("Only owners and admins can invite members");
        return;
      }

      // Generate invitation token
      const invitationToken = crypto.randomUUID();

      // Create invitation
      const { error: inviteError } = await supabase
        .from("team_invitations")
        .insert({
          organization_id: orgMember.organization_id,
          email,
          role,
          invited_by: user.id,
          invitation_token: invitationToken,
        });

      if (inviteError) throw inviteError;

      // Send invitation email via edge function
      const { error: emailError } = await supabase.functions.invoke("send-team-invitation", {
        body: { email, invitationToken, role },
      });

      if (emailError) {
        console.error("Email error:", emailError);
        toast.warning("Invitation created but email failed to send. Share the invitation link manually.");
      } else {
        toast.success("Invitation sent successfully!");
      }

      setEmail("");
      setRole("member");
    } catch (error: any) {
      console.error("Error sending invitation:", error);
      toast.error(error.message || "Failed to send invitation");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout userRole="creditor">
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Invite Team Member</h1>
          <p className="text-muted-foreground">Send an invitation to join your organization</p>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-primary" />
              <CardTitle>Send Invitation</CardTitle>
            </div>
            <CardDescription>
              The user will receive an email with instructions to join your organization
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleInvite} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="email">Email Address *</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="teammate@example.com"
                  required
                />
                <p className="text-xs text-muted-foreground">
                  They'll need to sign up or log in with this email
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="role">Role *</Label>
                <Select value={role} onValueChange={(value: "member" | "admin") => setRole(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="member">Member</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
                <div className="text-xs text-muted-foreground space-y-1">
                  <p><strong>Member:</strong> Can view and submit cases</p>
                  <p><strong>Admin:</strong> Can manage cases and invite other members</p>
                  <p><strong>Owner:</strong> Full control (cannot be assigned via invitation)</p>
                </div>
              </div>

              <div className="flex gap-3">
                <Button type="submit" disabled={loading}>
                  {loading ? "Sending..." : "Send Invitation"}
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => navigate("/creditor/organization")}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
