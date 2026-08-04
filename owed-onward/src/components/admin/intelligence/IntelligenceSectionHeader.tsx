import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronDown, Plus } from "lucide-react";

interface IntelligenceSectionHeaderProps {
  icon: any;
  title: string;
  count: number;
  isOpen: boolean;
  onToggle: () => void;
  onAdd: () => void;
}

export function IntelligenceSectionHeader({
  icon: Icon,
  title,
  count,
  isOpen,
  onToggle,
  onAdd,
}: IntelligenceSectionHeaderProps) {
  return (
    <div className="flex items-center gap-2 w-full py-2 px-3 bg-muted/50 rounded-md">
      <CollapsibleTrigger asChild>
        <button
          className="flex items-center gap-2 flex-1 hover:bg-muted/80 rounded transition-colors text-left"
          type="button"
        >
          <Icon className="h-4 w-4 text-primary" />
          <span className="font-medium text-sm">{title}</span>
          {count > 0 && (
            <Badge variant="secondary" className="text-xs">
              {count}
            </Badge>
          )}
          <ChevronDown className={`h-4 w-4 ml-auto transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </button>
      </CollapsibleTrigger>
      <Button 
        variant="ghost" 
        size="sm" 
        className="h-7 px-2"
        onClick={(e) => {
          e.stopPropagation();
          onAdd();
        }}
        type="button"
      >
        <Plus className="h-4 w-4" />
      </Button>
    </div>
  );
}
