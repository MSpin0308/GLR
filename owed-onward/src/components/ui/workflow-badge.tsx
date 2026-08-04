import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { 
  Inbox, 
  FileSignature, 
  CheckCircle, 
  Target, 
  DollarSign, 
  XCircle,
  Clock,
  AlertCircle
} from "lucide-react";

interface WorkflowBadgeProps {
  status: string;
  className?: string;
}

const statusConfig = {
  pending_review: {
    label: "Pending Review",
    icon: Inbox,
    color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
    stage: "Intake"
  },
  contract_pending: {
    label: "Contract Pending",
    icon: FileSignature,
    color: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
    stage: "Contracts"
  },
  contract_signed: {
    label: "Contract Signed",
    icon: CheckCircle,
    color: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400",
    stage: "Contracts"
  },
  active: {
    label: "Active",
    icon: Target,
    color: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
    stage: "Enforcement"
  },
  settled: {
    label: "Settled",
    icon: DollarSign,
    color: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400",
    stage: "Collected"
  },
  closed: {
    label: "Closed",
    icon: XCircle,
    color: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
    stage: "Complete"
  },
  dormant: {
    label: "Dormant",
    icon: Clock,
    color: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400",
    stage: "On Hold"
  },
  legal_action: {
    label: "Legal Action",
    icon: AlertCircle,
    color: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
    stage: "Legal"
  },
  rejected: {
    label: "Rejected",
    icon: XCircle,
    color: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
    stage: "Declined"
  },
};

export function WorkflowBadge({ status, className }: WorkflowBadgeProps) {
  const config = statusConfig[status as keyof typeof statusConfig] || {
    label: status,
    icon: AlertCircle,
    color: "bg-gray-100 text-gray-800",
    stage: "Unknown"
  };

  const Icon = config.icon;

  return (
    <Badge 
      variant="outline" 
      className={cn(
        "flex items-center gap-1.5 font-medium",
        config.color,
        className
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      <span>{config.label}</span>
    </Badge>
  );
}

export function WorkflowStage({ status }: { status: string }) {
  const config = statusConfig[status as keyof typeof statusConfig];
  if (!config) return null;

  return (
    <div className="text-xs text-muted-foreground">
      Stage: {config.stage}
    </div>
  );
}
