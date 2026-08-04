import * as React from "react";
import { useRolodexSearch } from "@/hooks/useRolodexSearch";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Building2, ChevronDown, Loader2, Plus } from "lucide-react";
import type { RolodexOrganization, OrgType } from "@/types/rolodex_types_uuid";

interface RolodexAutocompleteProps {
  type: OrgType;
  state?: string;
  label?: string;
  placeholder?: string;
  onSelect: (org: RolodexOrganization) => void;
  onCreateNew?: (name: string) => void;
  showTags?: boolean;
  tagFilter?: string[];
}

export function RolodexAutocomplete({
  type,
  state,
  label,
  placeholder = "Search organization…",
  onSelect,
  onCreateNew,
  showTags = true,
  tagFilter,
}: RolodexAutocompleteProps) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [selected, setSelected] = React.useState<RolodexOrganization | null>(null);

  const { results, loading } = useRolodexSearch({ query, orgType: type, state });
  
  // Filter by tags if tagFilter is provided
  const filteredResults = React.useMemo(() => {
    if (!results) return [];
    if (!tagFilter?.length) return results;
    return results.filter((r: any) => {
      const tags = r.tags ?? [];
      return tagFilter.every((t) => tags.includes(t));
    });
  }, [results, tagFilter]);

  const handleSelect = (org: RolodexOrganization) => {
    setSelected(org);
    setOpen(false);
    onSelect(org);
  };

  const handleCreate = () => {
    if (onCreateNew && query) {
      onCreateNew(query);
      setOpen(false);
    }
  };

  return (
    <div className="space-y-2">
      {label && <label className="text-sm font-medium">{label}</label>}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between"
          >
            <div className="flex items-center gap-2 truncate">
              <Building2 className="h-4 w-4 shrink-0" />
              <span className="truncate">
                {selected ? selected.display_name || selected.legal_name : placeholder}
              </span>
            </div>
            <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[400px] p-0" align="start">
          <Command shouldFilter={false}>
            <CommandInput
              placeholder={placeholder}
              value={query}
              onValueChange={setQuery}
            />
            <CommandList>
              {loading && (
                <div className="flex items-center justify-center py-6 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Searching…
                </div>
              )}
              {!loading && results.length === 0 && (
                <CommandEmpty>
                  {onCreateNew ? (
                    <div className="flex flex-col items-center gap-2 py-6">
                      <p className="text-sm text-muted-foreground">No matches found.</p>
                      <Button size="sm" onClick={handleCreate}>
                        <Plus className="h-4 w-4 mr-2" />
                        Create "{query}"
                      </Button>
                    </div>
                  ) : (
                    "No results found."
                  )}
                </CommandEmpty>
              )}
              {!loading && filteredResults.length > 0 && (
                <CommandGroup>
                  {filteredResults.map((org: any) => (
                    <CommandItem
                      key={org.id}
                      value={org.id}
                      onSelect={() => handleSelect(org)}
                      className="flex items-center justify-between gap-2"
                    >
                      <div className="flex flex-col gap-1">
                        <div className="font-medium">{org.display_name || org.legal_name}</div>
                        {org.jurisdiction && (
                          <div className="text-xs text-muted-foreground">
                            {[org.jurisdiction.city, org.jurisdiction.state]
                              .filter(Boolean)
                              .join(", ")}
                          </div>
                        )}
                        {showTags && org.tags?.length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {org.tags.slice(0, 4).map((tag: string) => (
                              <Badge key={tag} variant="outline" className="text-[10px]">
                                {tag}
                              </Badge>
                            ))}
                            {org.tags.length > 4 && (
                              <Badge variant="secondary" className="text-[10px]">
                                +{org.tags.length - 4}
                              </Badge>
                            )}
                          </div>
                        )}
                      </div>
                      <Badge variant="secondary" className="shrink-0">
                        Score: {org.data_quality_score}
                      </Badge>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}
