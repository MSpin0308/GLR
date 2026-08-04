import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { TrendingUp } from "lucide-react";

interface Recovery {
  amount: number;
  county: string;
  state: string;
  days_to_recovery: number;
}

export default function LiveStatsTicker() {
  const [recoveries, setRecoveries] = useState<Recovery[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const fetchRecoveries = async () => {
      const { data } = await supabase
        .from('recent_recoveries')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);
      
      if (data) {
        setRecoveries(data);
      }
    };

    fetchRecoveries();
  }, []);

  useEffect(() => {
    if (recoveries.length === 0) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % recoveries.length);
    }, 4000);

    return () => clearInterval(interval);
  }, [recoveries.length]);

  if (recoveries.length === 0) return null;

  const current = recoveries[currentIndex];

  return (
    <div className="bg-accent/10 border border-accent/20 rounded-lg py-3 px-6 overflow-hidden">
      <div className="flex items-center gap-3 justify-center text-sm animate-in fade-in duration-500">
        <TrendingUp className="w-4 h-4 text-accent shrink-0" />
        <div className="font-medium text-foreground">
          <span className="text-accent font-bold">${current.amount.toLocaleString()}</span>
          {" "}collected in {current.county} County, {current.state}
          {" "}— {current.days_to_recovery} days
        </div>
      </div>
    </div>
  );
}
