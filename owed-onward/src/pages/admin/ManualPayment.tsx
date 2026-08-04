import { useState } from 'react';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { DollarSign, CreditCard, Check, AlertCircle, Search, ShieldCheck, Edit } from 'lucide-react';
import { useCaseSearch } from '@/hooks/useCaseSearch';
import { useQuery } from '@tanstack/react-query';

const PAYMENT_SOURCES = [
  { value: 'check_employer', label: 'Check from Employer (Garnishment)' },
  { value: 'check_debtor', label: 'Check from Debtor' },
  { value: 'check_sheriff', label: 'Check from Sheriff/Levy' },
  { value: 'check_court', label: 'Check from Court' },
  { value: 'ach', label: 'ACH Transfer' },
  { value: 'wire', label: 'Wire Transfer' },
  { value: 'debtor_card', label: 'Credit Card (Phone Payment)' },
  { value: 'other', label: 'Other' },
];

export default function ManualPayment() {
  const [paymentMethod, setPaymentMethod] = useState<'check' | 'card'>('check');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCase, setSelectedCase] = useState<any>(null);
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [source, setSource] = useState('');
  const [notes, setNotes] = useState('');
  const [checkNumber, setCheckNumber] = useState('');
  const [payerName, setPayerName] = useState('');
  const [cardholderName, setCardholderName] = useState('');
  const [processing, setProcessing] = useState(false);

  // Debtor verification states
  const [isVerified, setIsVerified] = useState(false);
  const [showUpdateForm, setShowUpdateForm] = useState(false);
  const [updatedDebtorInfo, setUpdatedDebtorInfo] = useState({
    debtor_address_line1: '',
    debtor_address_line2: '',
    debtor_city: '',
    debtor_state: '',
    debtor_zip_code: '',
    debtor_phone: '',
    debtor_email: '',
  });

  const { results: caseResults, loading: searchLoading } = useCaseSearch({ query: searchQuery, limit: 20 });
  const { data: stripeConfigured } = useQuery({
    queryKey: ['stripe-configured'],
    queryFn: async () => false
  });

  const calculateTotalWithFee = (netAmount: number) => {
    const stripeFee = Math.round((netAmount / 0.971 + 30) - netAmount);
    return { stripeFee, total: netAmount + stripeFee };
  };

  const netAmountNum = parseFloat(amount) || 0;
  const { stripeFee, total } = calculateTotalWithFee(Math.round(netAmountNum * 100));

  const handleSelectCase = (caseData: any) => {
    setSelectedCase(caseData);
    setSearchQuery(`${caseData.case_number} - ${caseData.debtor_name}`);
    setOpen(false);
    
    // Reset verification state
    setIsVerified(false);
    setShowUpdateForm(false);
    
    // Populate update form with current data
    setUpdatedDebtorInfo({
      debtor_address_line1: caseData.debtor_address_line1 || '',
      debtor_address_line2: caseData.debtor_address_line2 || '',
      debtor_city: caseData.debtor_city || '',
      debtor_state: caseData.debtor_state || '',
      debtor_zip_code: caseData.debtor_zip_code || '',
      debtor_phone: caseData.debtor_phone || '',
      debtor_email: caseData.debtor_email || '',
    });
  };

  const handleUpdateDebtorInfo = async () => {
    if (!selectedCase) return;

    try {
      const { error } = await supabase
        .from('cases')
        .update(updatedDebtorInfo)
        .eq('id', selectedCase.id);

      if (error) throw error;

      // Log the update in audit trail
      await supabase.from('case_activities').insert({
        case_id: selectedCase.id,
        activity_type: 'debtor_info_updated',
        description: 'Debtor contact information updated during payment entry',
        performed_at: new Date().toISOString(),
        internal_only: true,
      });

      // Update selected case with new info
      setSelectedCase({ ...selectedCase, ...updatedDebtorInfo });
      
      toast.success('Debtor information updated successfully');
      setShowUpdateForm(false);
      setIsVerified(true);
    } catch (error: any) {
      console.error('Update error:', error);
      toast.error(error.message || 'Failed to update debtor information');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedCase || !amount || !source) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (!isVerified) {
      toast.error('Please verify debtor information before processing payment');
      return;
    }

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (paymentMethod === 'check' && !checkNumber) {
      toast.error('Please enter check number');
      return;
    }

    if (paymentMethod === 'card' && !stripeConfigured) {
      toast.error('Stripe is not configured. Please add Stripe keys in API Settings.');
      return;
    }

    setProcessing(true);

    try {
      if (paymentMethod === 'card') {
        toast.error('Stripe integration coming soon. Please configure in API Settings first.');
        setProcessing(false);
        return;
      }

      const { data, error } = await supabase.functions.invoke('process-payment', {
        body: {
          case_id: selectedCase.id,
          gross_cents: Math.round(amountNum * 100),
          fee_cents: 0,
          payment_date: paymentDate,
          source,
          notes: `Check #${checkNumber} from ${payerName || 'Unknown'}${notes ? '. ' + notes : ''}`,
          payment_method: 'manual_entry',
          external_tx_id: null,
        },
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error || 'Payment processing failed');

      // Log verification in audit trail
      await supabase.from('case_activities').insert({
        case_id: selectedCase.id,
        activity_type: 'debtor_verified',
        description: 'Debtor identity verified before payment processing',
        performed_at: new Date().toISOString(),
        internal_only: true,
      });

      toast.success(`Payment of $${amountNum.toFixed(2)} processed successfully`);

      setSelectedCase(null);
      setSearchQuery('');
      setAmount('');
      setCheckNumber('');
      setPayerName('');
      setCardholderName('');
      setNotes('');
      setSource('');
      setPaymentMethod('check');
      setIsVerified(false);
      setShowUpdateForm(false);
    } catch (error: any) {
      console.error('Payment error:', error);
      toast.error(error.message || 'Failed to process payment');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Manual Payment Entry</h1>
          <p className="text-muted-foreground mt-2">Record check payments or process credit card payments over the phone</p>
        </div>

        <Card className="p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-3">
              <Label>Payment Method *</Label>
              <RadioGroup value={paymentMethod} onValueChange={(v: any) => setPaymentMethod(v)}>
                <div className="flex items-center space-x-2 border rounded-lg p-4 hover:bg-accent cursor-pointer">
                  <RadioGroupItem value="check" id="check" />
                  <Label htmlFor="check" className="flex items-center gap-2 cursor-pointer flex-1">
                    <Check className="h-4 w-4" />
                    <div>
                      <div className="font-medium">Check Received</div>
                      <div className="text-sm text-muted-foreground">Record a check payment manually</div>
                    </div>
                  </Label>
                </div>
                <div className="flex items-center space-x-2 border rounded-lg p-4 hover:bg-accent cursor-pointer">
                  <RadioGroupItem value="card" id="card" />
                  <Label htmlFor="card" className="flex items-center gap-2 cursor-pointer flex-1">
                    <CreditCard className="h-4 w-4" />
                    <div>
                      <div className="font-medium">Process Credit Card</div>
                      <div className="text-sm text-muted-foreground">
                        {stripeConfigured ? 'Process payment via Stripe' : 'Configure Stripe in API Settings first'}
                      </div>
                    </div>
                  </Label>
                </div>
              </RadioGroup>
            </div>

            <div className="space-y-2">
              <Label>Select Case *</Label>
              <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" role="combobox" className="w-full justify-between">
                    {selectedCase ? `${selectedCase.case_number} - ${selectedCase.debtor_name}` : "Search by case number or debtor name..."}
                    <Search className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-full p-0" align="start">
                  <Command shouldFilter={false}>
                    <CommandInput placeholder="Type to search..." value={searchQuery} onValueChange={setSearchQuery} />
                    <CommandList>
                      {searchLoading && <div className="p-4 text-sm text-muted-foreground">Searching...</div>}
                      {!searchLoading && caseResults.length === 0 && searchQuery.length >= 2 && <CommandEmpty>No cases found.</CommandEmpty>}
                      {!searchLoading && searchQuery.length < 2 && <div className="p-4 text-sm text-muted-foreground">Type at least 2 characters to search</div>}
                      <CommandGroup>
                        {caseResults.map((caseData: any) => (
                          <CommandItem key={caseData.id} value={caseData.id} onSelect={() => handleSelectCase(caseData)} className="cursor-pointer">
                            <div className="flex flex-col gap-1">
                              <div className="font-medium">{caseData.case_number} - {caseData.debtor_name}</div>
                              <div className="text-sm text-muted-foreground">
                                {caseData.organization?.display_name} • ${caseData.original_judgment_amount?.toLocaleString()}
                              </div>
                            </div>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            {selectedCase && (
              <Card className="p-6 border-primary/20 bg-primary/5">
                <div className="flex items-start gap-3 mb-4">
                  <ShieldCheck className="h-5 w-5 text-primary mt-1" />
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg mb-1">Debtor Verification</h3>
                    <p className="text-sm text-muted-foreground">Confirm identity before accepting payment for compliance</p>
                  </div>
                </div>

                {!showUpdateForm ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Name</p>
                        <p className="font-medium">{selectedCase.debtor_name}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">SSN (Last 4)</p>
                        <p className="font-medium">****{selectedCase.debtor_ssn_last4 || 'N/A'}</p>
                      </div>
                      <div className="col-span-2">
                        <p className="text-muted-foreground">Address</p>
                        <p className="font-medium">
                          {selectedCase.debtor_address_line1 || 'Not provided'}
                          {selectedCase.debtor_address_line2 && <>, {selectedCase.debtor_address_line2}</>}
                          {selectedCase.debtor_city && selectedCase.debtor_state && (
                            <><br />{selectedCase.debtor_city}, {selectedCase.debtor_state} {selectedCase.debtor_zip_code}</>
                          )}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Phone</p>
                        <p className="font-medium">{selectedCase.debtor_phone || 'Not provided'}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Email</p>
                        <p className="font-medium">{selectedCase.debtor_email || 'Not provided'}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 pt-4 border-t">
                      <div className="flex items-center space-x-2">
                        <Checkbox 
                          id="verified" 
                          checked={isVerified} 
                          onCheckedChange={(checked) => setIsVerified(checked as boolean)}
                        />
                        <Label htmlFor="verified" className="cursor-pointer font-medium">
                          Information Verified
                        </Label>
                      </div>
                      <Button 
                        type="button" 
                        variant="outline" 
                        size="sm" 
                        onClick={() => setShowUpdateForm(true)}
                        className="ml-auto"
                      >
                        <Edit className="h-4 w-4 mr-2" />
                        Update Information
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid gap-4">
                      <div className="space-y-2">
                        <Label>Address Line 1</Label>
                        <Input 
                          value={updatedDebtorInfo.debtor_address_line1}
                          onChange={(e) => setUpdatedDebtorInfo({ ...updatedDebtorInfo, debtor_address_line1: e.target.value })}
                          placeholder="Street address"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Address Line 2</Label>
                        <Input 
                          value={updatedDebtorInfo.debtor_address_line2}
                          onChange={(e) => setUpdatedDebtorInfo({ ...updatedDebtorInfo, debtor_address_line2: e.target.value })}
                          placeholder="Apt, suite, etc. (optional)"
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <Label>City</Label>
                          <Input 
                            value={updatedDebtorInfo.debtor_city}
                            onChange={(e) => setUpdatedDebtorInfo({ ...updatedDebtorInfo, debtor_city: e.target.value })}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>State</Label>
                          <Select 
                            value={updatedDebtorInfo.debtor_state}
                            onValueChange={(value) => setUpdatedDebtorInfo({ ...updatedDebtorInfo, debtor_state: value })}
                          >
                            <SelectTrigger><SelectValue placeholder="State" /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="MI">Michigan</SelectItem>
                              <SelectItem value="IL">Illinois</SelectItem>
                              <SelectItem value="IN">Indiana</SelectItem>
                              <SelectItem value="WI">Wisconsin</SelectItem>
                              <SelectItem value="MN">Minnesota</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label>ZIP Code</Label>
                          <Input 
                            value={updatedDebtorInfo.debtor_zip_code}
                            onChange={(e) => setUpdatedDebtorInfo({ ...updatedDebtorInfo, debtor_zip_code: e.target.value })}
                            maxLength={10}
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Phone</Label>
                          <Input 
                            value={updatedDebtorInfo.debtor_phone}
                            onChange={(e) => setUpdatedDebtorInfo({ ...updatedDebtorInfo, debtor_phone: e.target.value })}
                            placeholder="(XXX) XXX-XXXX"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Email</Label>
                          <Input 
                            type="email"
                            value={updatedDebtorInfo.debtor_email}
                            onChange={(e) => setUpdatedDebtorInfo({ ...updatedDebtorInfo, debtor_email: e.target.value })}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2 pt-4 border-t">
                      <Button type="button" onClick={handleUpdateDebtorInfo}>
                        Save Changes
                      </Button>
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={() => {
                          setShowUpdateForm(false);
                          setUpdatedDebtorInfo({
                            debtor_address_line1: selectedCase.debtor_address_line1 || '',
                            debtor_address_line2: selectedCase.debtor_address_line2 || '',
                            debtor_city: selectedCase.debtor_city || '',
                            debtor_state: selectedCase.debtor_state || '',
                            debtor_zip_code: selectedCase.debtor_zip_code || '',
                            debtor_phone: selectedCase.debtor_phone || '',
                            debtor_email: selectedCase.debtor_email || '',
                          });
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            )}

            <div className="space-y-2">
              <Label htmlFor="amount">Payment Amount *</Label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input id="amount" type="number" step="0.01" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} className="pl-9" required />
              </div>
              {paymentMethod === 'card' && amount && parseFloat(amount) > 0 && (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Total to charge debtor: <strong>${(total / 100).toFixed(2)}</strong> (includes ${(stripeFee / 100).toFixed(2)} processing fee)
                  </AlertDescription>
                </Alert>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="date">Payment Date *</Label>
              <Input id="date" type="date" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} required />
            </div>

            {paymentMethod === 'check' && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="source">Payment Source *</Label>
                  <Select value={source} onValueChange={setSource} required>
                    <SelectTrigger><SelectValue placeholder="Select payment source" /></SelectTrigger>
                    <SelectContent>
                      {PAYMENT_SOURCES.filter(s => s.value !== 'debtor_card').map(option => (
                        <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="checkNumber">Check Number *</Label>
                    <Input id="checkNumber" placeholder="e.g., 1234" value={checkNumber} onChange={(e) => setCheckNumber(e.target.value)} required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="payerName">Payer Name</Label>
                    <Input id="payerName" placeholder="Who wrote the check" value={payerName} onChange={(e) => setPayerName(e.target.value)} />
                  </div>
                </div>
              </>
            )}

            {paymentMethod === 'card' && (
              <>
                {!stripeConfigured && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      Stripe is not configured. Please add your Stripe API keys in <a href="/admin/api-settings" className="underline font-medium">API Settings</a> before processing credit card payments.
                    </AlertDescription>
                  </Alert>
                )}
                <div className="space-y-2">
                  <Label htmlFor="cardholderName">Cardholder Name *</Label>
                  <Input id="cardholderName" placeholder="Name on card" value={cardholderName} onChange={(e) => setCardholderName(e.target.value)} disabled={!stripeConfigured} required />
                </div>
                <div className="space-y-2">
                  <Label>Card Information *</Label>
                  <div className="border rounded-lg p-4 bg-muted">
                    <p className="text-sm text-muted-foreground text-center">
                      {stripeConfigured ? 'Stripe card input will appear here' : 'Configure Stripe to enable card processing'}
                    </p>
                  </div>
                </div>
              </>
            )}

            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" placeholder="Additional payment details..." value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
            </div>

            <Button type="submit" className="w-full" disabled={processing || (paymentMethod === 'card' && !stripeConfigured)}>
              {processing ? 'Processing...' : `Process ${paymentMethod === 'card' ? 'Card ' : ''}Payment`}
            </Button>
          </form>

          <div className="mt-6 pt-6 border-t space-y-2">
            <h3 className="font-semibold text-sm">Payment Processing:</h3>
            <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
              <li>All payments are held for 90 days before release to client</li>
              <li>Non-recoverable costs are deducted from first payment(s)</li>
              <li>Commission split applies after cost recovery</li>
              <li>Check payments: Manual entry, deposited via your bank</li>
              <li>Card payments: Processed immediately via Stripe with fee passed to debtor</li>
            </ul>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
