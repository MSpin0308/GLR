import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { CheckCircle, XCircle, UserPlus } from "lucide-react";

interface Invitation {
  id: string;
  organization_id: string;
  email: string;
  role: string;
  status: string;
  expires_at: string;
  organizations: {
    name: string;
    is_individual: boolean;
  };
}

export default function AcceptInvitation() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setError("Invalid invitation link");
      setLoading(false);
      return;
    }

    fetchInvitation();
  }, [token]);

  const fetchInvitation = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        // Redirect to login with return URL
        navigate(`/auth?redirect=/creditor/accept-invitation?token=${token}`);
        return;
      }

      const { data, error: fetchError } = await supabase
        .from("team_invitations")
        .select(`
          *,
          organizations (
            name,
            is_individual
          )
        `)
        .eq("invitation_token", token)
        .eq("status", "pending")
        .single();

      if (fetchError || !data) {
        setError("Invitation not found or has expired");
        return;
      }

      // Check if invitation email matches user email
      if (data.email.toLowerCase() !== user.email?.toLowerCase()) {
        setError("This invitation was sent to a different email address");
        return;
      }

      // Check if already a member
      const { data: existingMember } = await supabase
        .from("organization_members")
        .select("id")
        .eq("organization_id", data.organization_id)
        .eq("user_id", user.id)
        .single();

      if (existingMember) {
        setError("You are already a member of this organization");
        return;
      }

      setInvitation(data);
    } catch (error: any) {
      console.error("Error fetching invitation:", error);
      setError("Failed to load invitation");
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async () => {
    if (!invitation) return;

    setAccepting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error("Not authenticated");
        return;
      }

      // Add user to organization
      const { error: memberError } = await supabase
        .from("organization_members")
        .insert({
          organization_id: invitation.organization_id,
          user_id: user.id,
          role: invitation.role as any,
        });

      if (memberError) throw memberError;

      // Update invitation status
      const { error: updateError } = await supabase
        .from("team_invitations")
        .update({
          status: "accepted",
          accepted_at: new Date().toISOString(),
        })
        .eq("id", invitation.id);

      if (updateError) throw updateError;

      toast.success("Successfully joined the organization!");
      navigate("/creditor");
    } catch (error: any) {
      console.error("Error accepting invitation:", error);
      toast.error(error.message || "Failed to accept invitation");
    } finally {
      setAccepting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading invitation...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <Card className="max-w-md w-full">
          <CardHeader>
            <div className="flex items-center gap-2">
              <XCircle className="h-5 w-5 text-destructive" />
              <CardTitle>Invalid Invitation</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground">{error}</p>
            <Button onClick={() => navigate("/creditor")} className="w-full">
              Go to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!invitation) return null;

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <Card className="max-w-md w-full">
        <CardHeader>
          <div className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-primary" />
            <CardTitle>Team Invitation</CardTitle>
          </div>
          <CardDescription>
            You've been invited to join an organization
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label className="text-muted-foreground">Organization</Label>
            <p className="font-medium text-lg">{invitation?.organizations?.name || "Unknown Organization"}</p>
          </div>

          <div className="space-y-2">
            <Label className="text-muted-foreground">Your Role</Label>
            <p className="font-medium capitalize">{invitation.role}</p>
          </div>

          <div className="space-y-2">
            <Label className="text-muted-foreground">Expires</Label>
            <p className="text-sm">
              {new Date(invitation.expires_at).toLocaleDateString()}
            </p>
          </div>

          <div className="flex gap-3">
            <Button 
              onClick={handleAccept} 
              disabled={accepting}
              className="flex-1"
            >
              {accepting ? "Accepting..." : "Accept Invitation"}
            </Button>
            <Button 
              variant="outline" 
              onClick={() => navigate("/creditor")}
              className="flex-1"
            >
              Decline
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Label({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={className}>{children}</p>;
}
