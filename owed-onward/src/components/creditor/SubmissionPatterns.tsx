import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BarChart3, TrendingUp } from "lucide-react";

interface SubmissionPattern {
  month: string;
  count: number;
  value: number;
}

interface SubmissionPatternsProps {
  submissionHistory: SubmissionPattern[];
}

export function SubmissionPatterns({ submissionHistory }: SubmissionPatternsProps) {
  const avgMonthlySubmissions = submissionHistory.length > 0
    ? submissionHistory.reduce((sum, h) => sum + h.count, 0) / submissionHistory.length
    : 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5" />
          Submission Patterns
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div className="flex justify-between items-center pb-3 border-b">
            <div>
              <p className="text-sm text-muted-foreground">Avg Monthly Submissions</p>
              <p className="text-2xl font-bold">{Math.round(avgMonthlySubmissions)}</p>
            </div>
            <Badge variant="secondary">
              <TrendingUp className="h-3 w-3 mr-1" />
              Last 6 months
            </Badge>
          </div>

          <div className="space-y-2">
            {submissionHistory.map((month) => (
              <div key={month.month} className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex justify-between mb-1">
                    <span className="text-sm font-medium">{month.month}</span>
                    <span className="text-sm text-muted-foreground">
                      {month.count} cases · ${month.value.toLocaleString()}
                    </span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-primary rounded-full transition-all"
                      style={{ 
                        width: `${avgMonthlySubmissions > 0 ? (month.count / (avgMonthlySubmissions * 2)) * 100 : 0}%` 
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
