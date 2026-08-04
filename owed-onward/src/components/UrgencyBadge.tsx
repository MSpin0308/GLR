import { Badge } from "@/components/ui/badge";
import { TrendingUp, Clock, CheckCircle2, Target } from "lucide-react";

interface UrgencyBadgeProps {
  type: "submissions" | "review-time" | "acceptance" | "active-cases" | "last-collection";
  state?: string;
}

export default function UrgencyBadge({ type, state }: UrgencyBadgeProps) {
  const badges = {
    submissions: {
      icon: TrendingUp,
      text: "🔥 23 judgments submitted this week",
      variant: "default" as const
    },
    "review-time": {
      icon: Clock,
      text: "⏱️ Our team reviews new cases within 24 hours",
      variant: "secondary" as const
    },
    acceptance: {
      icon: CheckCircle2,
      text: "📊 Current acceptance rate: 94%",
      variant: "default" as const
    },
    "active-cases": {
      icon: Target,
      text: state ? `🎯 12 active cases in ${state} right now` : "🎯 147 creditors getting paid",
      variant: "secondary" as const
    },
    "last-collection": {
      icon: CheckCircle2,
      text: state ? `✅ Last ${state} judgment collected: 3 days ago` : "✅ Recent collection: 2 days ago",
      variant: "default" as const
    }
  };

  const badge = badges[type];
  const Icon = badge.icon;

  return (
    <Badge variant={badge.variant} className="px-4 py-2 text-sm font-medium">
      <Icon className="w-4 h-4 mr-2" />
      {badge.text}
    </Badge>
  );
}
