import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { FileText, Check, Clock } from "lucide-react";
import { toast } from "sonner";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";

interface ContractDocument {
  id: string;
  case_id: string;
  file_name: string;
  document_type: string;
  created_at: string;
  signed_at: string | null;
  parent_contract_id: string | null;
  related_case_ids: string[];
  file_path: string;
  case: {
    case_number: string;
    debtor_name: string;
    original_judgment_amount: number;
    status: string;
    commission_rate_snapshot: number | null;
    judgment_state: string;
  };
}

export default function Contracts() {
  const navigate = useNavigate();
  const [contracts, setContracts] = useState<ContractDocument[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchContracts();
  }, []);

  const fetchContracts = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Get user's cases
      const { data: cases } = await supabase
        .from("cases")
        .select("id")
        .eq("creditor_id", user.id);

      if (!cases || cases.length === 0) {
        setContracts([]);
        setLoading(false);
        return;
      }

      const caseIds = cases.map(c => c.id);

      // Fetch all contract documents - only show for contract_pending or contract_signed status
      const { data: docs, error } = await supabase
        .from("documents")
        .select(`
          id,
          case_id,
          file_name,
          document_type,
          created_at,
          signed_at,
          parent_contract_id,
          related_case_ids,
          file_path,
          case:cases!documents_case_id_fkey(
            case_number,
            debtor_name,
            original_judgment_amount,
            status,
            commission_rate_snapshot,
            judgment_state
          )
        `)
        .in('case_id', caseIds)
        .in('document_type', ['assignment_of_judgment', 'acknowledgment_of_assignment'])
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Filter to only show documents where case status is contract_pending or contract_signed
      const filteredDocs = docs?.filter(doc => 
        doc.case?.status === 'contract_pending' || doc.case?.status === 'contract_signed'
      ) || [];

      // Group by case for better display
      const grouped = filteredDocs.reduce((acc: any, doc) => {
        const caseId = doc.case_id;
        if (!acc[caseId]) {
          acc[caseId] = {
            case: doc.case,
            documents: [],
          };
        }
        acc[caseId].documents.push(doc);
        return acc;
      }, {});

      const typedDocs = filteredDocs.map(doc => ({
        ...doc,
        related_case_ids: Array.isArray(doc.related_case_ids) 
          ? (doc.related_case_ids as string[])
          : []
      }));
      
      setContracts(typedDocs);
    } catch (error: any) {
      console.error("Error fetching contracts:", error);
      toast.error("Failed to load contracts");
    } finally {
      setLoading(false);
    }
  };

  const getDocumentTypeName = (type: string, parentContractId: string | null) => {
    if (parentContractId) {
      return 'Amendment Contract';
    }
    switch (type) {
      case 'assignment_of_judgment':
        return 'Assignment Contract';
      case 'acknowledgment_of_assignment':
        return 'Acknowledgment';
      default:
        return type.replace(/_/g, ' ');
    }
  };

  const getStatusBadge = (signed: boolean) => {
    if (signed) {
      return (
        <Badge variant="default">
          <Check className="h-3 w-3 mr-1" />
          Signed
        </Badge>
      );
    }
    return (
      <Badge variant="secondary">
        <Clock className="h-3 w-3 mr-1" />
        Pending
      </Badge>
    );
  };

  return (
    <DashboardLayout userRole="creditor">
      <div className="max-w-7xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold">Contracts</h1>

        <Card>
          <CardHeader>
            <CardTitle>All Contract Documents</CardTitle>
            <p className="text-sm text-muted-foreground">
              View and sign contract documents for your cases
            </p>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8 text-muted-foreground">
                Loading contracts...
              </div>
            ) : contracts.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No contracts found</p>
                <p className="text-sm mt-2">Contracts will appear here once cases are approved</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Case Number</TableHead>
                    <TableHead>Debtor</TableHead>
                    <TableHead>Document Type</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Commission Rate</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {contracts.map((contract) => (
                    <TableRow key={contract.id}>
                      <TableCell className="font-mono text-sm">
                        {contract.case.case_number}
                      </TableCell>
                      <TableCell>{contract.case.debtor_name}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-muted-foreground" />
                          {getDocumentTypeName(contract.document_type, contract.parent_contract_id)}
                        </div>
                      </TableCell>
                      <TableCell>
                        ${contract.case.original_judgment_amount.toFixed(2)}
                      </TableCell>
                      <TableCell>
                        {contract.case.commission_rate_snapshot 
                          ? `${contract.case.commission_rate_snapshot}%`
                          : 'Not set'}
                      </TableCell>
                      <TableCell>
                        {new Date(contract.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(!!contract.signed_at)}
                      </TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          variant={contract.signed_at ? "outline" : "default"}
                          onClick={() => navigate(`/creditor/contracts/sign?case_id=${contract.case_id}`)}
                          disabled={!!contract.signed_at}
                        >
                          {contract.signed_at ? "View" : "Sign"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
