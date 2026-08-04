import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, ShieldCheck, AlertCircle } from "lucide-react";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";

interface MFAChallengeProps {
  userId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export function MFAChallenge({ userId, onSuccess, onCancel }: MFAChallengeProps) {
  const [code, setCode] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [useBackupCode, setUseBackupCode] = useState(false);
  const [backupCode, setBackupCode] = useState("");

  const handleVerify = async () => {
    const verificationCode = useBackupCode ? backupCode : code;
    
    if (!verificationCode || (useBackupCode ? verificationCode.length < 8 : verificationCode.length < 6)) {
      setError("Please enter a valid code");
      return;
    }

    setIsVerifying(true);
    setError(null);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/mfa-verify`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "apikey": import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          },
          body: JSON.stringify({
            userId,
            code: verificationCode,
            action: "verify"
          }),
        }
      );

      const result = await response.json();

      if (result.success) {
        onSuccess();
      } else {
        setError(result.error || "Invalid verification code");
      }
    } catch (err) {
      console.error("MFA verification error:", err);
      setError("Failed to verify code. Please try again.");
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
          <ShieldCheck className="h-6 w-6 text-primary" />
        </div>
        <CardTitle>Two-Factor Authentication</CardTitle>
        <CardDescription>
          {useBackupCode 
            ? "Enter one of your backup codes to continue"
            : "Enter the 6-digit code from your authenticator app"
          }
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <div className="flex items-center gap-2 p-3 text-sm text-destructive bg-destructive/10 rounded-md">
            <AlertCircle className="h-4 w-4" />
            {error}
          </div>
        )}

        {useBackupCode ? (
          <div className="space-y-2">
            <Label htmlFor="backup-code">Backup Code</Label>
            <Input
              id="backup-code"
              value={backupCode}
              onChange={(e) => setBackupCode(e.target.value.toUpperCase())}
              placeholder="XXXXXXXX"
              className="font-mono text-center text-lg tracking-wider"
              maxLength={8}
            />
          </div>
        ) : (
          <div className="flex justify-center">
            <InputOTP
              maxLength={6}
              value={code}
              onChange={(value) => setCode(value)}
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
        )}

        <Button 
          onClick={handleVerify} 
          className="w-full" 
          disabled={isVerifying}
        >
          {isVerifying ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Verifying...
            </>
          ) : (
            "Verify"
          )}
        </Button>

        <div className="flex justify-between text-sm">
          <Button
            variant="link"
            className="p-0 h-auto text-muted-foreground"
            onClick={() => {
              setUseBackupCode(!useBackupCode);
              setError(null);
              setCode("");
              setBackupCode("");
            }}
          >
            {useBackupCode ? "Use authenticator app" : "Use backup code"}
          </Button>
          <Button
            variant="link"
            className="p-0 h-auto text-muted-foreground"
            onClick={onCancel}
          >
            Cancel
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
