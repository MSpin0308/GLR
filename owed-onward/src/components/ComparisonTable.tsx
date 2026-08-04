import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle2, X, AlertCircle } from "lucide-react";

export default function ComparisonTable() {
  const methods = [
    {
      name: "DIY Collection",
      features: [
        { text: "Time consuming", status: "negative" },
        { text: "No legal expertise", status: "negative" },
        { text: "Debtors often ignore", status: "negative" },
        { text: "No upfront cost", status: "positive" },
        { text: "Full control", status: "positive" },
      ],
    },
    {
      name: "Traditional Attorney",
      features: [
        { text: "High upfront fees", status: "negative" },
        { text: "Hourly billing adds up", status: "negative" },
        { text: "Legal knowledge", status: "positive" },
        { text: "Court representation", status: "positive" },
        { text: "May not specialize in collections", status: "warning" },
      ],
    },
    {
      name: "Collection Agency",
      features: [
        { text: "Low success rate on judgments", status: "warning" },
        { text: "Gives up quickly", status: "warning" },
        { text: "High percentage fees (30-50%)", status: "negative" },
        { text: "No upfront cost", status: "positive" },
        { text: "Volume-based approach", status: "warning" },
      ],
    },
    {
      name: "Great Lakes Recovery",
      features: [
        { text: "No upfront fees", status: "positive" },
        { text: "Specialized in judgments", status: "positive" },
        { text: "Multi-state expertise", status: "positive" },
        { text: "Transparent reporting", status: "positive" },
        { text: "Competitive rates (25-33%)", status: "positive" },
      ],
      highlighted: true,
    },
  ];

  const getIcon = (status: string) => {
    switch (status) {
      case "positive":
        return <CheckCircle2 className="w-4 h-4 text-accent" />;
      case "negative":
        return <X className="w-4 h-4 text-destructive" />;
      case "warning":
        return <AlertCircle className="w-4 h-4 text-yellow-600" />;
      default:
        return null;
    }
  };

  return (
    <div className="grid md:grid-cols-4 gap-4">
      {methods.map((method, idx) => (
        <Card 
          key={idx} 
          className={method.highlighted ? "border-2 border-primary shadow-lg" : ""}
        >
          <CardContent className="pt-6">
            <div className="mb-6">
              {method.highlighted && (
                <div className="text-xs font-bold text-primary mb-2 uppercase tracking-wider">
                  Best Value
                </div>
              )}
              <h3 className="font-bold text-lg text-foreground">{method.name}</h3>
            </div>
            
            <ul className="space-y-3">
              {method.features.map((feature, fidx) => (
                <li key={fidx} className="flex items-start gap-2 text-sm">
                  {getIcon(feature.status)}
                  <span className={
                    feature.status === "positive" 
                      ? "text-foreground" 
                      : feature.status === "negative"
                      ? "text-muted-foreground"
                      : "text-muted-foreground"
                  }>
                    {feature.text}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
