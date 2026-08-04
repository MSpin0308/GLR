import { Link, useLocation } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FileText, Package, Handshake } from "lucide-react";

type SubmissionNavItem = {
  label: string;
  description: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
};

const ITEMS: SubmissionNavItem[] = [
  {
    label: "Single Judgment",
    description: "One case or a few details",
    to: "/submit-your-case",
    icon: FileText,
  },
  {
    label: "Multiple Judgments",
    description: "Bulk submissions & pricing",
    to: "/bulk-case-submission",
    icon: Package,
  },
  {
    label: "Partner Program",
    description: "Recurring / client-based volume",
    to: "/become-a-partner",
    icon: Handshake,
  },
];

export function SubmissionTypeNav({ className }: { className?: string }) {
  const { pathname } = useLocation();

  return (
    <nav aria-label="Submission type" className={cn(className)}>
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3">
            <div className="text-sm font-semibold text-foreground">Choose the right form:</div>

            <div className="grid gap-3 md:grid-cols-3">
              {ITEMS.map((item) => {
                const active = pathname === item.to;
                const Icon = item.icon;

                return (
                  <Button
                    key={item.to}
                    asChild
                    variant={active ? "default" : "outline"}
                    className={cn(
                      "h-auto justify-start gap-3 rounded-xl px-4 py-4 text-left",
                      active ? "shadow-sm" : "bg-card"
                    )}
                    aria-current={active ? "page" : undefined}
                  >
                    <Link to={item.to}>
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="flex flex-col">
                        <span className="font-semibold">{item.label}</span>
                        <span className="text-xs text-muted-foreground">{item.description}</span>
                      </span>
                    </Link>
                  </Button>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>
    </nav>
  );
}
