import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { Shield, CheckCircle } from 'lucide-react';

export default function VerifyCase() {
  const navigate = useNavigate();
  const [step, setStep] = useState<'input' | 'otp' | 'success'>('input');
  const [caseNumber, setCaseNumber] = useState('');
  const [ssnLast4, setSsnLast4] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestOTP = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!caseNumber || !ssnLast4) {
      toast.error('Please enter both case number and last 4 digits of SSN');
      return;
    }

    if (ssnLast4.length !== 4 || !/^\d+$/.test(ssnLast4)) {
      toast.error('SSN last 4 must be exactly 4 digits');
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-otp', {
        body: {
          case_number: caseNumber,
          ssn_last4: ssnLast4,
        },
      });

      if (error) throw error;

      if (!data.success) {
        throw new Error(data.error || 'Verification failed');
      }

      toast.success(data.message || 'Verification code sent to your email');
      setStep('otp');
    } catch (error: any) {
      console.error('OTP request error:', error);
      toast.error(error.message || 'Failed to send verification code');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!otpCode || otpCode.length !== 6) {
      toast.error('Please enter the 6-digit verification code');
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('verify-otp', {
        body: {
          case_number: caseNumber,
          ssn_last4: ssnLast4,
          otp_code: otpCode,
        },
      });

      if (error) throw error;

      if (!data.success) {
        throw new Error(data.error || 'Verification failed');
      }

      toast.success('Case verified successfully!');
      setStep('success');

      // Redirect to dashboard after 2 seconds
      setTimeout(() => {
        navigate('/debtor');
      }, 2000);
    } catch (error: any) {
      console.error('OTP verification error:', error);
      toast.error(error.message || 'Invalid or expired verification code');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto py-8">
      <div className="max-w-md mx-auto">
        <div className="text-center mb-8">
          <Shield className="w-16 h-16 mx-auto mb-4 text-primary" />
          <h1 className="text-3xl font-bold mb-2">Verify Your Case</h1>
          <p className="text-muted-foreground">
            Link your case to your account to view balance and make payments
          </p>
        </div>

        {step === 'input' && (
          <Card className="p-6">
            <form onSubmit={handleRequestOTP} className="space-y-6">
              <div>
                <Label htmlFor="caseNumber">Case Number</Label>
                <Input
                  id="caseNumber"
                  type="text"
                  value={caseNumber}
                  onChange={(e) => setCaseNumber(e.target.value.toUpperCase())}
                  placeholder="e.g., MI-2024-001"
                  className="mt-2"
                  required
                />
              </div>

              <div>
                <Label htmlFor="ssnLast4">Last 4 Digits of SSN</Label>
                <Input
                  id="ssnLast4"
                  type="text"
                  maxLength={4}
                  value={ssnLast4}
                  onChange={(e) => setSsnLast4(e.target.value.replace(/\D/g, ''))}
                  placeholder="****"
                  className="mt-2"
                  required
                />
                <p className="text-sm text-muted-foreground mt-1">
                  Enter the last 4 digits of your Social Security Number
                </p>
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Verifying...' : 'Send Verification Code'}
              </Button>
            </form>

            <div className="mt-6 p-4 bg-muted rounded-lg text-sm">
              <p className="font-semibold mb-2">Security Notice:</p>
              <p className="text-muted-foreground">
                A verification code will be sent to the email address on file for this case.
                This code will expire in 15 minutes.
              </p>
            </div>
          </Card>
        )}

        {step === 'otp' && (
          <Card className="p-6">
            <form onSubmit={handleVerifyOTP} className="space-y-6">
              <div>
                <Label htmlFor="otpCode">Verification Code</Label>
                <Input
                  id="otpCode"
                  type="text"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  className="mt-2 text-center text-2xl tracking-widest"
                  required
                  autoFocus
                />
                <p className="text-sm text-muted-foreground mt-2 text-center">
                  Enter the 6-digit code sent to your email
                </p>
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Verifying...' : 'Verify Code'}
              </Button>

              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => setStep('input')}
              >
                Back
              </Button>
            </form>

            <div className="mt-6 text-center">
              <Button
                variant="link"
                onClick={handleRequestOTP}
                disabled={loading}
                className="text-sm"
              >
                Resend verification code
              </Button>
            </div>
          </Card>
        )}

        {step === 'success' && (
          <Card className="p-6 text-center">
            <CheckCircle className="w-16 h-16 mx-auto mb-4 text-green-500" />
            <h2 className="text-2xl font-bold mb-2">Case Verified!</h2>
            <p className="text-muted-foreground mb-4">
              Your case has been successfully linked to your account.
            </p>
            <p className="text-sm text-muted-foreground">
              Redirecting to your dashboard...
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}
