import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Phone, Check, Voicemail, PhoneOff, Mail, ChevronDown } from "lucide-react";

export type ContactOutcome = "reached" | "voicemail" | "no_answer" | "wrong_number" | "email_only";

interface ContactOutcomeDropdownProps {
  currentOutcome: ContactOutcome | null | undefined;
  contactAttempts: number;
  onSelectOutcome: (outcome: ContactOutcome) => void;
  disabled?: boolean;
}

const OUTCOMES: { value: ContactOutcome; label: string; icon: React.ReactNode; color: string }[] = [
  { value: "reached", label: "Reached - Spoke with lead", icon: <Check className="h-4 w-4" />, color: "text-green-600" },
  { value: "voicemail", label: "Left Voicemail", icon: <Voicemail className="h-4 w-4" />, color: "text-yellow-600" },
  { value: "no_answer", label: "No Answer", icon: <PhoneOff className="h-4 w-4" />, color: "text-orange-600" },
  { value: "wrong_number", label: "Wrong Number", icon: <Phone className="h-4 w-4" />, color: "text-red-600" },
  { value: "email_only", label: "Email Only - Couldn't Call", icon: <Mail className="h-4 w-4" />, color: "text-blue-600" },
];

export function ContactOutcomeDropdown({
  currentOutcome,
  contactAttempts,
  onSelectOutcome,
  disabled = false,
}: ContactOutcomeDropdownProps) {
  const currentConfig = currentOutcome ? OUTCOMES.find((o) => o.value === currentOutcome) : null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          size="sm"
          variant={currentOutcome ? "secondary" : "outline"}
          disabled={disabled}
          className="gap-1"
        >
          {currentConfig ? (
            <>
              <span className={currentConfig.color}>{currentConfig.icon}</span>
              <span className="hidden sm:inline">{getShortLabel(currentOutcome)}</span>
            </>
          ) : (
            <>
              <Phone className="h-3 w-3" />
              <span className="hidden sm:inline">Contact</span>
            </>
          )}
          <ChevronDown className="h-3 w-3 ml-1" />
          {contactAttempts > 0 && (
            <Badge variant="outline" className="ml-1 h-5 px-1 text-xs">
              {contactAttempts}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <DropdownMenuLabel className="flex items-center justify-between">
          Log Contact Attempt
          {contactAttempts > 0 && (
            <Badge variant="outline" className="text-xs">
              {contactAttempts} prior attempt{contactAttempts !== 1 ? "s" : ""}
            </Badge>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {OUTCOMES.map((outcome) => (
          <DropdownMenuItem
            key={outcome.value}
            onClick={() => onSelectOutcome(outcome.value)}
            className="cursor-pointer"
          >
            <span className={`mr-2 ${outcome.color}`}>{outcome.icon}</span>
            {outcome.label}
            {currentOutcome === outcome.value && (
              <Check className="h-4 w-4 ml-auto text-primary" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function getShortLabel(outcome: ContactOutcome | null | undefined): string {
  switch (outcome) {
    case "reached":
      return "Reached";
    case "voicemail":
      return "Voicemail";
    case "no_answer":
      return "No Answer";
    case "wrong_number":
      return "Wrong #";
    case "email_only":
      return "Email Only";
    default:
      return "Contact";
  }
}

export function getContactOutcomeLabel(outcome: ContactOutcome | null | undefined): string {
  const config = OUTCOMES.find((o) => o.value === outcome);
  return config?.label || "Unknown";
}

export function getContactOutcomeBadge(outcome: ContactOutcome | null | undefined) {
  if (!outcome) return null;
  
  const config = OUTCOMES.find((o) => o.value === outcome);
  if (!config) return null;

  return (
    <Badge variant="outline" className={`gap-1 ${config.color}`}>
      {config.icon}
      {getShortLabel(outcome)}
    </Badge>
  );
}
