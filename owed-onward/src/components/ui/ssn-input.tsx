import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Eye, EyeOff } from "lucide-react";

interface SSNInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
}

export function SSNInput({ value, onChange, placeholder = "XXX-XX-XXXX", disabled, required }: SSNInputProps) {
  const [showSSN, setShowSSN] = useState(false);

  // Format SSN with dashes as user types
  const formatSSN = (input: string) => {
    // Remove all non-digits
    const digits = input.replace(/\D/g, '');
    
    // Limit to 9 digits
    const limited = digits.slice(0, 9);
    
    // Format with dashes
    if (limited.length <= 3) {
      return limited;
    } else if (limited.length <= 5) {
      return `${limited.slice(0, 3)}-${limited.slice(3)}`;
    } else {
      return `${limited.slice(0, 3)}-${limited.slice(3, 5)}-${limited.slice(5)}`;
    }
  };

  // Mask SSN for display (show only last 4)
  const maskSSN = (ssn: string) => {
    const digits = ssn.replace(/\D/g, '');
    if (digits.length < 4) return ssn;
    return `***-**-${digits.slice(-4)}`;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatSSN(e.target.value);
    onChange(formatted);
  };

  return (
    <div className="relative">
      <Input
        type={showSSN ? "text" : "password"}
        value={showSSN ? value : (value ? maskSSN(value) : '')}
        onChange={handleChange}
        placeholder={placeholder}
        disabled={disabled}
        required={required}
        className="pr-10"
        autoComplete="off"
      />
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
        onClick={() => setShowSSN(!showSSN)}
        tabIndex={-1}
      >
        {showSSN ? (
          <EyeOff className="h-4 w-4 text-muted-foreground" />
        ) : (
          <Eye className="h-4 w-4 text-muted-foreground" />
        )}
      </Button>
    </div>
  );
}

interface SSNDisplayProps {
  ssn: string | null | undefined;
  canReveal?: boolean;
}

export function SSNDisplay({ ssn, canReveal = true }: SSNDisplayProps) {
  const [revealed, setRevealed] = useState(false);

  if (!ssn) {
    return <span className="text-muted-foreground italic">Not provided</span>;
  }

  // Get last 4 for masked display
  const digits = ssn.replace(/\D/g, '');
  const masked = digits.length >= 4 ? `***-**-${digits.slice(-4)}` : ssn;
  
  // Format full SSN for revealed display
  const formatFull = (s: string) => {
    const d = s.replace(/\D/g, '');
    if (d.length < 9) return s;
    return `${d.slice(0, 3)}-${d.slice(3, 5)}-${d.slice(5, 9)}`;
  };

  if (!canReveal) {
    return <span className="font-mono">{masked}</span>;
  }

  return (
    <div className="flex items-center gap-2">
      <span className="font-mono">{revealed ? formatFull(ssn) : masked}</span>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-6 px-2"
        onClick={() => setRevealed(!revealed)}
      >
        {revealed ? (
          <EyeOff className="h-3 w-3" />
        ) : (
          <Eye className="h-3 w-3" />
        )}
      </Button>
    </div>
  );
}
