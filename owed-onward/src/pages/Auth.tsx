import { useState, useEffect } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Shield, Eye, EyeOff, ArrowLeft, Loader2, Check, X, Lock } from "lucide-react";
import { toast } from "sonner";
import { MFAChallenge } from "@/components/auth/MFAChallenge";

type UserRole = "creditor" | "debtor";
type AuthView = "signin" | "signup" | "forgot-password" | "mfa-challenge";

interface InvitationData {
  lead: {
    full_name: string;
    email: string;
    phone: string;
    state: string;
  };
  invitation_id: string;
  lead_id: string;
}

interface LockoutInfo {
  isLocked: boolean;
  lockedUntil: string | null;
  failedAttempts: number;
}

// Password strength calculation
const getPasswordStrength = (password: string): { score: number; label: string; color: string } => {
  let score = 0;
  if (password.length >= 6) score++;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  
  if (score <= 1) return { score, label: "Weak", color: "bg-destructive" };
  if (score <= 3) return { score, label: "Medium", color: "bg-yellow-500" };
  return { score, label: "Strong", color: "bg-green-500" };
};

const Auth = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [isLoading, setIsLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState<UserRole>("creditor");
  const [entityType, setEntityType] = useState<"individual" | "business">("individual");
  const [companyName, setCompanyName] = useState("");
  const [invitationData, setInvitationData] = useState<InvitationData | null>(null);
  const [invitationToken, setInvitationToken] = useState<string | null>(null);
  const [loadingInvitation, setLoadingInvitation] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  
  // New state for enhanced UX
  const [authView, setAuthView] = useState<AuthView>("signin");
  const [showPassword, setShowPassword] = useState(false);
  const [signupPassword, setSignupPassword] = useState("");
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState("");
  const [resetEmailSent, setResetEmailSent] = useState(false);
  
  // MFA and security state
  const [pendingMfaUserId, setPendingMfaUserId] = useState<string | null>(null);
  const [pendingUserRole, setPendingUserRole] = useState<string | null>(null);
  const [lockoutInfo, setLockoutInfo] = useState<LockoutInfo | null>(null);
  const [lockoutCountdown, setLockoutCountdown] = useState<number>(0);

  // Lockout countdown timer
  useEffect(() => {
    if (lockoutInfo?.isLocked && lockoutInfo.lockedUntil) {
      const updateCountdown = () => {
        const remaining = Math.max(0, Math.floor((new Date(lockoutInfo.lockedUntil!).getTime() - Date.now()) / 1000));
        setLockoutCountdown(remaining);
        
        if (remaining <= 0) {
          setLockoutInfo(null);
        }
      };
      
      updateCountdown();
      const interval = setInterval(updateCountdown, 1000);
      return () => clearInterval(interval);
    }
  }, [lockoutInfo]);

  // Check if user is already logged in and redirect accordingly
  useEffect(() => {
    const checkExistingSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session?.user) {
        // User is already logged in, redirect based on role
        const { data: roleData } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", session.user.id)
          .single();

        let role = roleData?.role || null;
        // Fallback: check user_metadata or profile
        if (!role) role = (session.user as any)?.user_metadata?.role || null;
        if (!role) {
          const { data: pData } = await supabase.from("profiles").select("role").eq("id", session.user.id).single();
          role = pData?.role || null;
        }

        if (role) {
          if (role === "admin" || role === "staff") {
            navigate("/admin", { replace: true });
          } else if (role === "creditor") {
            navigate("/creditor", { replace: true });
          } else if (role === "debtor") {
            navigate("/debtor", { replace: true });
          }
        }
      }
      setCheckingSession(false);
    };

    checkExistingSession();
  }, [navigate]);

  useEffect(() => {
    const token = searchParams.get("invitation");
    if (token) {
      setInvitationToken(token);
      loadInvitationData(token);
    }
  }, [searchParams]);

  const loadInvitationData = async (token: string) => {
    setLoadingInvitation(true);
    try {
      console.log("Loading invitation with token:", token);
      
      // Get the invitation with embedded lead data in metadata
      const { data: invitation, error: invError } = await supabase
        .from("lead_invitations")
        .select("*")
        .eq("invitation_token", token)
        .eq("status", "pending")
        .single();

      console.log("Invitation query result:", { invitation, error: invError });

      if (invError || !invitation) {
        console.error("Invitation error:", invError);
        toast.error("Invalid or expired invitation");
        setLoadingInvitation(false);
        return;
      }

      // Check expiration
      if (new Date(invitation.expires_at) < new Date()) {
        console.log("Invitation expired at:", invitation.expires_at);
        toast.error("This invitation has expired");
        setLoadingInvitation(false);
        return;
      }

      console.log("Invitation metadata:", invitation.metadata);

      // Get lead data from metadata
      const metadata = invitation.metadata as { lead_data?: { full_name: string; email: string; phone: string; state: string } };
      const leadData = metadata?.lead_data;
      
      console.log("Extracted lead data:", leadData);
      
      if (!leadData) {
        console.error("No lead data in invitation metadata. Metadata:", invitation.metadata);
        toast.error("This invitation link is outdated. Please request a new one.");
        setLoadingInvitation(false);
        return;
      }

      console.log("Setting invitation data:", leadData);

      setInvitationData({
        lead: {
          full_name: leadData.full_name,
          email: leadData.email,
          phone: leadData.phone,
          state: leadData.state,
        },
        invitation_id: invitation.id,
        lead_id: invitation.lead_id,
      });
      setSelectedRole("creditor"); // Invitations are for creditors
      
      console.log("Invitation loaded successfully");
    } catch (error) {
      console.error("Error loading invitation:", error);
      toast.error("Failed to load invitation");
    } finally {
      setLoadingInvitation(false);
    }
  };

  // Check account lockout status
  const checkLockout = async (email: string): Promise<LockoutInfo | null> => {
    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/check-login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "apikey": import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          },
          body: JSON.stringify({
            action: "check-lockout",
            email: email.toLowerCase(),
          }),
        }
      );

      const result = await response.json();
      return result;
    } catch (err) {
      console.error("Lockout check error:", err);
      return null;
    }
  };

  // Log login attempt
  const logLoginAttempt = async (email: string, success: boolean, failureReason?: string) => {
    try {
      await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/check-login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "apikey": import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          },
          body: JSON.stringify({
            action: "log-attempt",
            email: email.toLowerCase(),
            success,
            failureReason,
          }),
        }
      );
    } catch (err) {
      console.error("Failed to log login attempt:", err);
    }
  };

  // Check if MFA is required
  const checkMfaRequired = async (userId: string): Promise<boolean> => {
    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/check-login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "apikey": import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          },
          body: JSON.stringify({
            action: "check-mfa",
            userId,
          }),
        }
      );

      const result = await response.json();
      return result.mfaRequired;
    } catch (err) {
      console.error("MFA check error:", err);
      return false;
    }
  };

  // Create session record
  const createSessionRecord = async (userId: string, sessionToken: string) => {
    try {
      await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/check-login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "apikey": import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          },
          body: JSON.stringify({
            action: "create-session",
            userId,
            sessionToken: sessionToken.slice(-20),
          }),
        }
      );
    } catch (err) {
      console.error("Failed to create session record:", err);
    }
  };

  const handleSignUp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    const fullName = formData.get("fullName") as string;

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/`,
        data: {
          full_name: fullName,
          role: selectedRole,
        },
      },
    });

    if (error) {
      // Better error messages
      if (error.message.includes("already registered")) {
        toast.error("An account with this email already exists. Try signing in instead.");
      } else {
        toast.error(error.message);
      }
      setIsLoading(false);
      return;
    }

    if (data.user) {
      console.log("User created:", data.user.id);
      
      // STEP 1: Create profile FIRST (required by user_roles FK)
      const { data: existingProfile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", data.user.id)
        .maybeSingle();
      
      if (existingProfile) {
        console.log("Profile already exists, skipping insert");
      } else {
        const { error: profileError } = await supabase
          .from("profiles")
          .insert({
            id: data.user.id,
            email,
            full_name: fullName,
          });

        if (profileError) {
          console.error("Profile creation error:", profileError);
          toast.error(`Failed to create profile: ${profileError.message}`);
          setIsLoading(false);
          return;
        }
        console.log("Profile created successfully");
      }
      
      // STEP 2: Insert role (after profile exists)
      const { data: existingRole } = await supabase
        .from("user_roles")
        .select("*")
        .eq("user_id", data.user.id)
        .maybeSingle();
      
      if (existingRole) {
        console.log("Role already exists for user, skipping insert");
      } else {
        const { error: roleError } = await supabase
          .from("user_roles")
          .insert({ user_id: data.user.id, role: selectedRole });

        if (roleError) {
          console.error("Role error details:", roleError);
          toast.error(`Failed to assign role: ${roleError.message}`);
          setIsLoading(false);
          return;
        }
        console.log("Role inserted successfully");
      }

      // If creditor, create organization automatically
      if (selectedRole === "creditor") {
        // For individuals, use their full name as the organization name (no suffix)
        // For businesses, use the company name they provided
        const orgName = entityType === "individual" ? fullName : companyName;

        const { data: orgData, error: orgError } = await supabase
          .from("organizations")
          .insert({
            name: orgName,
            contact_email: email,
            created_by: data.user.id,
            is_individual: entityType === "individual",
          })
          .select()
          .single();

        if (orgError) {
          console.error("Org error:", orgError);
        } else if (orgData) {
          // Add user to organization_members as OWNER (creator of org)
          const { error: memberError } = await supabase
            .from("organization_members")
            .insert({
              organization_id: orgData.id,
              user_id: data.user.id,
              role: 'owner', // Creator should always be owner
            });

          if (memberError) {
            console.error("Organization member error:", memberError);
          }
        }
      }

      // If this was an invitation signup, mark invitation as accepted
      if (invitationToken && invitationData) {
        await supabase
          .from("lead_invitations")
          .update({
            status: "accepted",
            used_at: new Date().toISOString(),
            created_user_id: data.user.id,
          })
          .eq("invitation_token", invitationToken);

        // Update lead with converted user
        await supabase
          .from("leads")
          .update({
            converted_user_id: data.user.id,
            converted_at: new Date().toISOString(),
            status: "converted",
          })
          .eq("id", invitationData.lead_id);
      }

      toast.success("Account created successfully!");
      navigate(selectedRole === "creditor" ? "/creditor" : "/debtor");
    }

    setIsLoading(false);
  };

  const handleSignIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    // Step 1: Check for account lockout
    const lockout = await checkLockout(email);
    if (lockout?.isLocked) {
      setLockoutInfo(lockout);
      setIsLoading(false);
      return;
    }

    // Step 2: Attempt sign in
    const { data: signInData, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      // Log failed attempt
      await logLoginAttempt(email, false, error.message);
      
      // Check if now locked out
      const newLockout = await checkLockout(email);
      if (newLockout?.isLocked) {
        setLockoutInfo(newLockout);
        toast.error("Too many failed attempts. Account temporarily locked.");
      } else if (error.message.includes("Invalid login credentials")) {
        const remaining = 5 - (newLockout?.failedAttempts || 0);
        toast.error(`Email or password is incorrect. ${remaining > 0 ? `${remaining} attempts remaining.` : ''}`);
      } else {
        toast.error(error.message);
      }
      setIsLoading(false);
      return;
    }

    if (!signInData.user) {
      toast.error("Sign in failed. Please try again.");
      setIsLoading(false);
      return;
    }

    // Log successful attempt
    await logLoginAttempt(email, true);

    // Get user role
    const { data: roleData } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", signInData.user.id)
      .single();

    // Fallback: check profile role if user_roles is empty
    let userRole = roleData?.role || null;
    if (!userRole) {
      userRole = (signInData.user as any)?.user_metadata?.role || null;
    }
    if (!userRole) {
      const { data: profileData } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", signInData.user.id)
        .single();
      userRole = profileData?.role || null;
    }

    // Step 3: Check if MFA is required
    const mfaRequired = await checkMfaRequired(signInData.user.id);
    
    if (mfaRequired) {
      // Show MFA challenge
      setPendingMfaUserId(signInData.user.id);
      setPendingUserRole(userRole);
      setAuthView("mfa-challenge");
      setIsLoading(false);
      return;
    }

    // Step 4: Create session record and redirect
    if (signInData.session) {
      await createSessionRecord(signInData.user.id, signInData.session.access_token);
    }

    redirectBasedOnRole(userRole);
    setIsLoading(false);
  };

  const handleMfaSuccess = async () => {
    // Create session record after MFA
    const { data: { session } } = await supabase.auth.getSession();
    if (session && pendingMfaUserId) {
      await createSessionRecord(pendingMfaUserId, session.access_token);
    }
    
    redirectBasedOnRole(pendingUserRole);
    setPendingMfaUserId(null);
    setPendingUserRole(null);
  };

  const handleMfaCancel = async () => {
    // Sign out the pending session
    await supabase.auth.signOut();
    setPendingMfaUserId(null);
    setPendingUserRole(null);
    setAuthView("signin");
    toast.info("Sign in cancelled");
  };

  const redirectBasedOnRole = (role: string | null) => {
    if (role === "admin" || role === "staff") {
      navigate("/admin", { replace: true });
    } else if (role === "creditor") {
      navigate("/creditor", { replace: true });
    } else if (role === "debtor") {
      navigate("/debtor", { replace: true });
    } else {
      navigate("/", { replace: true });
    }
  };

  const handleForgotPassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    const { error } = await supabase.auth.resetPasswordForEmail(forgotPasswordEmail, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    if (error) {
      toast.error(error.message);
      setIsLoading(false);
      return;
    }

    setResetEmailSent(true);
    toast.success("Password reset email sent! Check your inbox.");
    setIsLoading(false);
  };

  const formatLockoutTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const passwordStrength = getPasswordStrength(signupPassword);

  if (checkingSession || loadingInvitation) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-accent/10">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center gap-4">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-muted-foreground">
                {checkingSession ? "Checking session..." : "Loading invitation..."}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // MFA Challenge View
  if (authView === "mfa-challenge" && pendingMfaUserId) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-accent/10 p-4">
        <MFAChallenge
          userId={pendingMfaUserId}
          onSuccess={handleMfaSuccess}
          onCancel={handleMfaCancel}
        />
      </div>
    );
  }

  // Forgot Password View
  if (authView === "forgot-password") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-accent/10 p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <Button 
              variant="ghost" 
              size="sm" 
              className="w-fit mb-2"
              onClick={() => {
                setAuthView("signin");
                setResetEmailSent(false);
                setForgotPasswordEmail("");
              }}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Sign In
            </Button>
            <CardTitle>Reset Your Password</CardTitle>
            <CardDescription>
              {resetEmailSent 
                ? "Check your email for a password reset link"
                : "Enter your email address and we'll send you a link to reset your password"
              }
            </CardDescription>
          </CardHeader>
          <CardContent>
            {resetEmailSent ? (
              <div className="space-y-4">
                <Alert>
                  <Check className="h-4 w-4 text-green-500" />
                  <AlertDescription>
                    We've sent a password reset link to <strong>{forgotPasswordEmail}</strong>. 
                    Check your inbox and click the link to set a new password.
                  </AlertDescription>
                </Alert>
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => {
                    setResetEmailSent(false);
                    setForgotPasswordEmail("");
                  }}
                >
                  Send to a different email
                </Button>
              </div>
            ) : (
              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="reset-email">Email Address</Label>
                  <Input
                    id="reset-email"
                    type="email"
                    placeholder="you@example.com"
                    value={forgotPasswordEmail}
                    onChange={(e) => setForgotPasswordEmail(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    "Send Reset Link"
                  )}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-accent/10 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Judgment Recovery Platform</CardTitle>
          <CardDescription>
            {invitationData ? "Complete your account setup" : "Sign in or create an account to continue"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Account Lockout Alert */}
          {lockoutInfo?.isLocked && (
            <Alert className="mb-4" variant="destructive">
              <Lock className="h-4 w-4" />
              <AlertDescription>
                Too many failed login attempts. Please try again in{" "}
                <strong>{formatLockoutTime(lockoutCountdown)}</strong>
              </AlertDescription>
            </Alert>
          )}
          
          {invitationData && (
            <Alert className="mb-4">
              <AlertDescription>
                You've been invited to join as a creditor. Your information has been pre-filled.
              </AlertDescription>
            </Alert>
          )}
          
          <Tabs defaultValue={invitationData ? "signup" : "signin"}>
            {!invitationData && (
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="signin">Sign In</TabsTrigger>
                <TabsTrigger value="signup">Sign Up</TabsTrigger>
              </TabsList>
            )}
            
            {!invitationData && (
              <TabsContent value="signin">
                <form onSubmit={handleSignIn} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signin-email">Email</Label>
                    <Input
                      id="signin-email"
                      name="email"
                      type="email"
                      placeholder="you@example.com"
                      required
                      disabled={lockoutInfo?.isLocked}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signin-password">Password</Label>
                    <div className="relative">
                      <Input
                        id="signin-password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        required
                        className="pr-10"
                        disabled={lockoutInfo?.isLocked}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <Eye className="h-4 w-4 text-muted-foreground" />
                        )}
                      </Button>
                    </div>
                  </div>
                  
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      variant="link"
                      className="px-0 text-sm"
                      onClick={() => setAuthView("forgot-password")}
                    >
                      Forgot Password?
                    </Button>
                  </div>
                  
                  <Button 
                    type="submit" 
                    className="w-full" 
                    disabled={isLoading || lockoutInfo?.isLocked}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Signing in...
                      </>
                    ) : (
                      "Sign In"
                    )}
                  </Button>
                </form>
              </TabsContent>
            )}
            
            <TabsContent value="signup">
              <form onSubmit={handleSignUp} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="signup-name">Full Name</Label>
                  <Input
                    id="signup-name"
                    name="fullName"
                    type="text"
                    placeholder="John Doe"
                    defaultValue={invitationData?.lead.full_name || ""}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-email">Email</Label>
                  <Input
                    id="signup-email"
                    name="email"
                    type="email"
                    placeholder="you@example.com"
                    defaultValue={invitationData?.lead.email || ""}
                    readOnly={!!invitationData}
                    className={invitationData ? "bg-muted cursor-not-allowed" : ""}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-password">Password</Label>
                  <div className="relative">
                    <Input
                      id="signup-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      minLength={6}
                      required
                      className="pr-10"
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <Eye className="h-4 w-4 text-muted-foreground" />
                      )}
                    </Button>
                  </div>
                  
                  {/* Password Strength Indicator */}
                  {signupPassword && (
                    <div className="space-y-1">
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((level) => (
                          <div
                            key={level}
                            className={`h-1 flex-1 rounded-full ${
                              level <= passwordStrength.score 
                                ? passwordStrength.color 
                                : "bg-muted"
                            }`}
                          />
                        ))}
                      </div>
                      <p className={`text-xs ${
                        passwordStrength.label === "Weak" ? "text-destructive" :
                        passwordStrength.label === "Medium" ? "text-yellow-600" :
                        "text-green-600"
                      }`}>
                        Password strength: {passwordStrength.label}
                      </p>
                      <div className="text-xs text-muted-foreground space-y-0.5">
                        <div className="flex items-center gap-1">
                          {signupPassword.length >= 8 ? (
                            <Check className="h-3 w-3 text-green-500" />
                          ) : (
                            <X className="h-3 w-3 text-muted-foreground" />
                          )}
                          <span>At least 8 characters</span>
                        </div>
                        <div className="flex items-center gap-1">
                          {/[A-Z]/.test(signupPassword) ? (
                            <Check className="h-3 w-3 text-green-500" />
                          ) : (
                            <X className="h-3 w-3 text-muted-foreground" />
                          )}
                          <span>One uppercase letter</span>
                        </div>
                        <div className="flex items-center gap-1">
                          {/[0-9]/.test(signupPassword) ? (
                            <Check className="h-3 w-3 text-green-500" />
                          ) : (
                            <X className="h-3 w-3 text-muted-foreground" />
                          )}
                          <span>One number</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                
                {!invitationData && (
                  <div className="space-y-2">
                    <Label>I am a:</Label>
                    <RadioGroup value={selectedRole} onValueChange={(value) => setSelectedRole(value as UserRole)}>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="creditor" id="creditor" />
                        <Label htmlFor="creditor" className="font-normal">
                          Creditor (Submit judgments for recovery)
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="debtor" id="debtor" />
                        <Label htmlFor="debtor" className="font-normal">
                          Debtor (Make payments on judgments)
                        </Label>
                      </div>
                    </RadioGroup>
                  </div>
                )}

                {selectedRole === "creditor" && (
                  <>
                    <div className="space-y-2">
                      <Label>Entity Type</Label>
                      <RadioGroup value={entityType} onValueChange={(value) => setEntityType(value as "individual" | "business")}>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="individual" id="individual" />
                          <Label htmlFor="individual" className="font-normal">Individual</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="business" id="business" />
                          <Label htmlFor="business" className="font-normal">Business/Organization</Label>
                        </div>
                      </RadioGroup>
                    </div>

                    {entityType === "business" && (
                      <div className="space-y-2">
                        <Label htmlFor="companyName">Company Name</Label>
                        <Input
                          id="companyName"
                          type="text"
                          placeholder="Enter company name"
                          value={companyName}
                          onChange={(e) => setCompanyName(e.target.value)}
                          required
                        />
                      </div>
                    )}
                  </>
                )}
                
                {/* Legal Acceptance Checkbox */}
                <Alert>
                  <Shield className="h-4 w-4" />
                  <AlertDescription className="text-sm">
                    By creating an account, you agree to our{" "}
                    <Link to="/legal/terms-of-service" className="underline hover:text-primary" target="_blank">
                      Terms of Service
                    </Link>
                    {" "}and{" "}
                    <Link to="/legal/privacy-policy" className="underline hover:text-primary" target="_blank">
                      Privacy Policy
                    </Link>
                    .
                  </AlertDescription>
                </Alert>
                
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating account...
                    </>
                  ) : (
                    "Create Account"
                  )}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;
