import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { DollarSign, Clock, CheckCircle, AlertCircle, Download } from 'lucide-react';
import { format } from 'date-fns';

interface ReadyPayment {
  payment_id: string;
  case_id: string;
  case_number: string;
  debtor_name: string;
  organization_id: string;
  organization_name: string;
  organization_display_name: string;
  gross_cents: number;
  net_cents: number;
  commission_rate_snapshot: number;
  released_at: string;
  payment_date: string;
}

interface OrganizationSummary {
  organization_id: string;
  organization_name: string;
  case_count: number;
  total_ready_cents: number;
  oldest_release_date: string;
  payments: ReadyPayment[];
}

export default function PaymentDistribution() {
  const queryClient = useQueryClient();
  const [selectedOrg, setSelectedOrg] = useState<OrganizationSummary | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  
  // Mark as paid form state
  const [distributionDate, setDistributionDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentMethod, setPaymentMethod] = useState('quickbooks_ach');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [notes, setNotes] = useState('');

  // Fetch ready-to-distribute payments
  const { data: readyPayments, isLoading } = useQuery({
    queryKey: ['ready-to-distribute'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('payments')
        .select(`
          id,
          case_id,
          gross_cents,
          fee_cents,
          net_cents,
          released_at,
          payment_date,
          source,
          distributed_to_client,
          cases!inner(
            case_number,
            debtor_name,
            organization_id,
            commission_rate_snapshot,
            organizations!inner(name)
          )
        `)
        .eq('hold_status', 'released')
        .eq('distributed_to_client', false);
      
      if (error) throw error;
      
      return (data || []).map((p: any) => ({
        payment_id: p.id,
        case_id: p.case_id,
        gross_cents: p.gross_cents,
        net_cents: p.net_cents,
        released_at: p.released_at,
        payment_date: p.payment_date,
        source: p.source,
        case_number: p.cases?.case_number || "",
        debtor_name: p.cases?.debtor_name || "",
        organization_id: p.cases?.organization_id || "",
        commission_rate_snapshot: p.cases?.commission_rate_snapshot || 0,
        organization_name: p.cases?.organizations?.name || "Unknown",
        organization_display_name: p.cases?.organizations?.name || "Unknown"
      })) as ReadyPayment[];
    }
  });

  // Group payments by organization
  const orgSummaries: OrganizationSummary[] = readyPayments
    ? Object.values(
        readyPayments.reduce((acc, payment) => {
          const orgId = payment.organization_id;
          if (!acc[orgId]) {
            acc[orgId] = {
              organization_id: orgId,
              organization_name: payment.organization_display_name || payment.organization_name,
              case_count: 0,
              total_ready_cents: 0,
              oldest_release_date: payment.released_at,
              payments: []
            };
          }
          
          // Calculate client share (after commission)
          const commissionRate = payment.commission_rate_snapshot || 0.35;
          const clientShareCents = Math.round(payment.net_cents * (1 - commissionRate));
          
          acc[orgId].case_count += 1;
          acc[orgId].total_ready_cents += clientShareCents;
          acc[orgId].payments.push(payment);
          
          if (new Date(payment.released_at) < new Date(acc[orgId].oldest_release_date)) {
            acc[orgId].oldest_release_date = payment.released_at;
          }
          
          return acc;
        }, {} as Record<string, OrganizationSummary>)
      ).sort((a, b) => new Date(a.oldest_release_date).getTime() - new Date(b.oldest_release_date).getTime())
    : [];

  // Calculate summary stats
  const totalReadyCents = orgSummaries.reduce((sum, org) => sum + org.total_ready_cents, 0);
  const totalOrgs = orgSummaries.length;
  
  // Calculate on-hold amount (stub for now - would need separate query)
  const totalOnHoldCents = 0;

  // Mark as paid mutation
  const markAsPaidMutation = useMutation({
    mutationFn: async (data: {
      organization_id: string;
      payment_ids: string[];
      amount_cents: number;
      case_id?: string;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      
      // Create distribution record
      const { data: distribution, error: distError } = await supabase
        .from('client_distributions')
        .insert({
          organization_id: data.organization_id,
          case_id: data.case_id,
          payment_ids: data.payment_ids,
          amount_cents: data.amount_cents,
          distribution_date: distributionDate,
          payment_method: paymentMethod,
          reference_number: referenceNumber || null,
          notes: notes || null,
          distributed_by: userData?.user?.id
        })
        .select()
        .single();
      
      if (distError) throw distError;
      
      // Update payments to mark as distributed
      const { error: updateError } = await supabase
        .from('payments')
        .update({
          distributed_to_client: true,
          distribution_id: distribution.id
        } as any)
        .in('id', data.payment_ids);
      
      if (updateError) throw updateError;
      
      return distribution;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ready-to-distribute'] });
      toast.success('Payment marked as distributed');
      setDialogOpen(false);
      setSelectedOrg(null);
      setReferenceNumber('');
      setNotes('');
    },
    onError: (error: Error) => {
      toast.error(`Failed to mark as paid: ${error.message}`);
    }
  });

  const handleMarkAsPaid = () => {
    if (!selectedOrg) return;
    
    markAsPaidMutation.mutate({
      organization_id: selectedOrg.organization_id,
      payment_ids: selectedOrg.payments.map(p => p.payment_id),
      amount_cents: selectedOrg.total_ready_cents,
      case_id: selectedOrg.payments.length === 1 ? selectedOrg.payments[0].case_id : undefined
    });
  };

  const openMarkAsPaidDialog = (org: OrganizationSummary) => {
    setSelectedOrg(org);
    setDialogOpen(true);
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Payment Distribution</h1>
          <p className="text-muted-foreground mt-2">
            Track and manage client payouts after 90-day hold period
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Ready to Distribute</CardTitle>
              <CheckCircle className="h-4 w-4 text-success" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                ${(totalReadyCents / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </div>
              <p className="text-xs text-muted-foreground">
                {totalOrgs} client{totalOrgs !== 1 ? 's' : ''}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">On Hold (90 days)</CardTitle>
              <Clock className="h-4 w-4 text-warning" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                ${(totalOnHoldCents / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </div>
              <p className="text-xs text-muted-foreground">
                Awaiting release
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Distributed This Month</CardTitle>
              <DollarSign className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">$0.00</div>
              <p className="text-xs text-muted-foreground">
                Coming soon
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Ready to Distribute Table */}
        <Card>
          <CardHeader>
            <CardTitle>Payments Ready for Distribution</CardTitle>
            <CardDescription>
              These payments have cleared the 90-day hold period and are ready to be paid to clients
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading...</div>
            ) : orgSummaries.length === 0 ? (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  No payments currently ready for distribution. Payments appear here after the 90-day hold period.
                </AlertDescription>
              </Alert>
            ) : (
              <div className="space-y-4">
                {orgSummaries.map((org) => (
                  <Card key={org.organization_id} className="border-l-4 border-l-success">
                    <CardContent className="pt-6">
                      <div className="flex items-center justify-between">
                        <div className="space-y-1">
                          <h3 className="font-semibold text-lg">{org.organization_name}</h3>
                          <p className="text-sm text-muted-foreground">
                            {org.case_count} case{org.case_count !== 1 ? 's' : ''} • 
                            Released since {format(new Date(org.oldest_release_date), 'MMM d, yyyy')}
                          </p>
                        </div>
                        <div className="text-right space-y-2">
                          <div className="text-2xl font-bold text-success">
                            ${(org.total_ready_cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </div>
                          <Button onClick={() => openMarkAsPaidDialog(org)} size="sm">
                            Mark as Paid
                          </Button>
                        </div>
                      </div>
                      
                      {/* Case breakdown */}
                      <Separator className="my-4" />
                      <div className="space-y-2">
                        <p className="text-sm font-medium">Cases included:</p>
                        {org.payments.map((payment) => {
                          const commissionRate = payment.commission_rate_snapshot || 0.35;
                          const clientShareCents = Math.round(payment.net_cents * (1 - commissionRate));
                          
                          return (
                            <div key={payment.payment_id} className="flex justify-between text-sm">
                              <span className="text-muted-foreground">
                                {payment.case_number} - {payment.debtor_name}
                              </span>
                              <span className="font-medium">
                                ${(clientShareCents / 100).toFixed(2)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Mark as Paid Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Mark Payment as Distributed</DialogTitle>
              <DialogDescription>
                Record that you've sent this payment to {selectedOrg?.organization_name} via your banking system or QuickBooks
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <Alert>
                <DollarSign className="h-4 w-4" />
                <AlertDescription>
                  Amount to distribute: <strong>${((selectedOrg?.total_ready_cents || 0) / 100).toFixed(2)}</strong>
                </AlertDescription>
              </Alert>

              <div className="space-y-2">
                <Label htmlFor="distributionDate">Distribution Date *</Label>
                <Input
                  id="distributionDate"
                  type="date"
                  value={distributionDate}
                  onChange={(e) => setDistributionDate(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="paymentMethod">Payment Method *</Label>
                <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="quickbooks_ach">QuickBooks ACH</SelectItem>
                    <SelectItem value="wire_transfer">Wire Transfer</SelectItem>
                    <SelectItem value="check">Check</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="referenceNumber">Reference/Transaction Number</Label>
                <Input
                  id="referenceNumber"
                  placeholder="e.g., QB Trans #12345, Check #678"
                  value={referenceNumber}
                  onChange={(e) => setReferenceNumber(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Internal Notes</Label>
                <Textarea
                  id="notes"
                  placeholder="Optional notes about this distribution..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                />
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleMarkAsPaid}
                disabled={markAsPaidMutation.isPending}
              >
                {markAsPaidMutation.isPending ? 'Saving...' : 'Mark as Distributed'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
