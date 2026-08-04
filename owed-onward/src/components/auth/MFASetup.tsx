import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, ShieldCheck, Copy, Check, AlertTriangle } from "lucide-react";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface MFASetupProps {
  onComplete: () => void;
  onSkip?: () => void;
}

export function MFASetup({ onComplete, onSkip }: MFASetupProps) {
  const [step, setStep] = useState<"intro" | "qr" | "verify" | "backup">("intro");
  const [isLoading, setIsLoading] = useState(false);
  const [secret, setSecret] = useState("");
  const [totpUri, setTotpUri] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [verificationCode, setVerificationCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const { toast } = useToast();

  const initiateSetup = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        setError("Not authenticated");
        return;
      }

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/mfa-setup`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${session.access_token}`,
            "apikey": import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          },
          body: JSON.stringify({ action: "setup" }),
        }
      );

      const result = await response.json();

      if (result.success) {
        setSecret(result.secret);
        setTotpUri(result.totpUri);
        setBackupCodes(result.backupCodes);
        setStep("qr");
      } else {
        setError(result.error || "Failed to initiate MFA setup");
      }
    } catch (err) {
      console.error("MFA setup error:", err);
      setError("Failed to setup MFA. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const verifyAndEnable = async () => {
    if (verificationCode.length !== 6) {
      setError("Please enter a 6-digit code");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setError("Not authenticated");
        return;
      }

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/mfa-verify`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "apikey": import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          },
          body: JSON.stringify({
            userId: user.id,
            code: verificationCode,
            action: "enable"
          }),
        }
      );

      const result = await response.json();

      if (result.success) {
        toast({
          title: "MFA Enabled",
          description: "Two-factor authentication has been enabled for your account.",
        });
        setStep("backup");
      } else {
        setError(result.error || "Invalid verification code");
      }
    } catch (err) {
      console.error("MFA verify error:", err);
      setError("Failed to verify code. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = async (text: string, index?: number) => {
    try {
      await navigator.clipboard.writeText(text);
      if (index !== undefined) {
        setCopiedIndex(index);
        setTimeout(() => setCopiedIndex(null), 2000);
      } else {
        setCopiedSecret(true);
        setTimeout(() => setCopiedSecret(false), 2000);
      }
      toast({
        title: "Copied!",
        description: "Copied to clipboard",
      });
    } catch (err) {
      console.error("Copy failed:", err);
    }
  };

  const copyAllBackupCodes = async () => {
    const codesText = backupCodes.join("\n");
    await copyToClipboard(codesText);
    toast({
      title: "All Codes Copied",
      description: "All backup codes have been copied to your clipboard",
    });
  };

  if (step === "intro") {
    return (
      <Card className="w-full max-w-md mx-auto">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
            <ShieldCheck className="h-8 w-8 text-primary" />
          </div>
          <CardTitle>Enable Two-Factor Authentication</CardTitle>
          <CardDescription>
            Add an extra layer of security to your account by requiring a verification code in addition to your password.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2 text-sm text-muted-foreground">
            <p>• Download an authenticator app (Google Authenticator, Authy, etc.)</p>
            <p>• Scan a QR code to link your account</p>
            <p>• Enter verification codes when signing in</p>
          </div>

          <Button onClick={initiateSetup} className="w-full" disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Setting up...
              </>
            ) : (
              "Get Started"
            )}
          </Button>

          {onSkip && (
            <Button variant="ghost" onClick={onSkip} className="w-full">
              Skip for now
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  if (step === "qr") {
    return (
      <Card className="w-full max-w-md mx-auto">
        <CardHeader className="text-center">
          <CardTitle>Scan QR Code</CardTitle>
          <CardDescription>
            Scan this QR code with your authenticator app, or enter the secret key manually.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* QR Code placeholder - In production, generate actual QR code */}
          <div className="bg-white p-4 rounded-lg mx-auto w-fit">
            <div className="w-48 h-48 bg-muted flex items-center justify-center rounded border-2 border-dashed">
              <div className="text-center text-sm text-muted-foreground p-4">
                <p className="font-medium">QR Code</p>
                <p className="text-xs mt-1">Open authenticator app</p>
                <p className="text-xs">and scan this code</p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-center">Or enter this secret key manually:</p>
            <div className="flex items-center gap-2 bg-muted p-3 rounded-md">
              <code className="flex-1 text-sm font-mono break-all">{secret}</code>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => copyToClipboard(secret)}
              >
                {copiedSecret ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
          </div>

          <Button onClick={() => setStep("verify")} className="w-full">
            I've Scanned the Code
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (step === "verify") {
    return (
      <Card className="w-full max-w-md mx-auto">
        <CardHeader className="text-center">
          <CardTitle>Verify Setup</CardTitle>
          <CardDescription>
            Enter the 6-digit code from your authenticator app to verify the setup.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex justify-center">
            <InputOTP
              maxLength={6}
              value={verificationCode}
              onChange={(value) => setVerificationCode(value)}
            >
              <InputOTPGroup>
                <InputOTPSlot index={0} />
                <InputOTPSlot index={1} />
                <InputOTPSlot index={2} />
                <InputOTPSlot index={3} />
                <InputOTPSlot index={4} />
                <InputOTPSlot index={5} />
              </InputOTPGroup>
            </InputOTP>
          </div>

          <Button onClick={verifyAndEnable} className="w-full" disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Verifying...
              </>
            ) : (
              "Verify & Enable"
            )}
          </Button>

          <Button variant="ghost" onClick={() => setStep("qr")} className="w-full">
            Back to QR Code
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (step === "backup") {
    return (
      <Card className="w-full max-w-md mx-auto">
        <CardHeader className="text-center">
          <CardTitle className="text-green-600 flex items-center justify-center gap-2">
            <ShieldCheck className="h-6 w-6" />
            MFA Enabled!
          </CardTitle>
          <CardDescription>
            Save these backup codes in a secure place. You can use them to access your account if you lose access to your authenticator app.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Important</AlertTitle>
            <AlertDescription>
              Each backup code can only be used once. Store them securely and don't share them with anyone.
            </AlertDescription>
          </Alert>

          <div className="grid grid-cols-2 gap-2">
            {backupCodes.map((code, index) => (
              <div
                key={index}
                className="flex items-center justify-between bg-muted p-2 rounded font-mono text-sm"
              >
                <span>{code}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0"
                  onClick={() => copyToClipboard(code, index)}
                >
                  {copiedIndex === index ? (
                    <Check className="h-3 w-3" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </Button>
              </div>
            ))}
          </div>

          <Button variant="outline" onClick={copyAllBackupCodes} className="w-full">
            <Copy className="mr-2 h-4 w-4" />
            Copy All Codes
          </Button>

          <Button onClick={onComplete} className="w-full">
            I've Saved My Backup Codes
          </Button>
        </CardContent>
      </Card>
    );
  }

  return null;
}
