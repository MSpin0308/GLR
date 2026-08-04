import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { User, Calendar, CreditCard, IdCard, CheckCircle2, Circle } from "lucide-react";
import { SSNDisplay } from "@/components/ui/ssn-input";

interface IdentitySectionProps {
  caseData: any;
  profileData: any;
}

function FieldRow({ label, value, icon: Icon }: { label: string; value: React.ReactNode; icon?: any }) {
  const hasValue = value && value !== "Not found";
  
  return (
    <div className="flex items-start gap-2">
      {hasValue ? (
        <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
      ) : (
        <Circle className="h-4 w-4 text-muted-foreground/50 mt-0.5 shrink-0" />
      )}
      <div className="flex-1 min-w-0">
        <div className="text-sm text-muted-foreground">{label}</div>
        <div className={`font-medium ${!hasValue ? 'text-muted-foreground/50 italic' : ''}`}>
          {value || "Not found"}
        </div>
      </div>
    </div>
  );
}

export function IdentitySection({ caseData, profileData }: IdentitySectionProps) {
  const aliases = profileData?.aliases || caseData?.debtor_aliases || [];
  const formerNames = profileData?.former_names || [];
  const usernames = profileData?.usernames || [];
  const emailPatterns = profileData?.email_patterns || [];
  const phonePatterns = profileData?.phone_patterns || [];
  
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <User className="h-5 w-5" />
          Identity Signals
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Full Name */}
          <div className="flex items-start gap-2">
            {caseData?.debtor_name ? (
              <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
            ) : (
              <Circle className="h-4 w-4 text-muted-foreground/50 mt-0.5 shrink-0" />
            )}
            <div>
              <div className="text-sm text-muted-foreground">Full Name</div>
              <div className={`font-medium ${!caseData?.debtor_name ? 'text-muted-foreground/50 italic' : ''}`}>
                {caseData?.debtor_name || "Not found"}
              </div>
              {caseData?.judgment_against_business && (
                <Badge variant="outline" className="mt-1">Business Entity</Badge>
              )}
            </div>
          </div>

          {/* Known Aliases */}
          <div className="flex items-start gap-2">
            {aliases.length > 0 ? (
              <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
            ) : (
              <Circle className="h-4 w-4 text-muted-foreground/50 mt-0.5 shrink-0" />
            )}
            <div>
              <div className="text-sm text-muted-foreground">Known Aliases</div>
              {aliases.length > 0 ? (
                <div className="flex flex-wrap gap-1 mt-1">
                  {aliases.map((alias: string, idx: number) => (
                    <Badge key={idx} variant="secondary" className="text-xs">
                      {alias}
                    </Badge>
                  ))}
                </div>
              ) : (
                <div className="font-medium text-muted-foreground/50 italic">Not found</div>
              )}
            </div>
          </div>

          {/* Former Names */}
          <div className="flex items-start gap-2">
            {formerNames.length > 0 ? (
              <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
            ) : (
              <Circle className="h-4 w-4 text-muted-foreground/50 mt-0.5 shrink-0" />
            )}
            <div>
              <div className="text-sm text-muted-foreground">Former Names</div>
              {formerNames.length > 0 ? (
                <div className="flex flex-wrap gap-1 mt-1">
                  {formerNames.map((name: string, idx: number) => (
                    <Badge key={idx} variant="secondary" className="text-xs">
                      {name}
                    </Badge>
                  ))}
                </div>
              ) : (
                <div className="font-medium text-muted-foreground/50 italic">Not found</div>
              )}
            </div>
          </div>

          {/* Username Variations */}
          <div className="flex items-start gap-2">
            {usernames.length > 0 ? (
              <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
            ) : (
              <Circle className="h-4 w-4 text-muted-foreground/50 mt-0.5 shrink-0" />
            )}
            <div>
              <div className="text-sm text-muted-foreground">Username Variations</div>
              {usernames.length > 0 ? (
                <div className="flex flex-wrap gap-1 mt-1">
                  {usernames.map((username: string, idx: number) => (
                    <Badge key={idx} variant="outline" className="text-xs font-mono">
                      {username}
                    </Badge>
                  ))}
                </div>
              ) : (
                <div className="font-medium text-muted-foreground/50 italic">Not found</div>
              )}
            </div>
          </div>

          {/* Date of Birth */}
          <FieldRow 
            label="Date of Birth" 
            value={caseData?.debtor_dob ? new Date(caseData.debtor_dob).toLocaleDateString() : null}
          />

          {/* Age/Status */}
          <FieldRow 
            label="Age/Status" 
            value={caseData?.debtor_age_or_status}
          />

          {/* Social Security Number */}
          <div className="flex items-start gap-2">
            {caseData?.debtor_ssn_full || caseData?.debtor_ssn_last4 ? (
              <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
            ) : (
              <Circle className="h-4 w-4 text-muted-foreground/50 mt-0.5 shrink-0" />
            )}
            <div>
              <div className="text-sm text-muted-foreground">Social Security Number</div>
              <div className="font-medium">
                {caseData?.debtor_ssn_full ? (
                  <SSNDisplay ssn={caseData.debtor_ssn_full} canReveal={true} />
                ) : caseData?.debtor_ssn_last4 ? (
                  <span className="font-mono">***-**-{caseData.debtor_ssn_last4}</span>
                ) : (
                  <span className="text-muted-foreground/50 italic">Not found</span>
                )}
              </div>
            </div>
          </div>

          {/* Driver's License */}
          <FieldRow 
            label="Driver's License" 
            value={caseData?.debtor_dl_number ? `${caseData.debtor_dl_state || ''} - ${caseData.debtor_dl_number}` : null}
          />

          {/* Marital Status */}
          <div className="flex items-start gap-2">
            {caseData?.debtor_marital_status ? (
              <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
            ) : (
              <Circle className="h-4 w-4 text-muted-foreground/50 mt-0.5 shrink-0" />
            )}
            <div>
              <div className="text-sm text-muted-foreground">Marital Status</div>
              <div className={`font-medium ${!caseData?.debtor_marital_status ? 'text-muted-foreground/50 italic' : 'capitalize'}`}>
                {caseData?.debtor_marital_status || "Not found"}
              </div>
            </div>
          </div>

          {/* Spouse Name */}
          <FieldRow 
            label="Spouse Name" 
            value={caseData?.debtor_spouse_name}
          />

          {/* Military Service */}
          <div className="flex items-start gap-2">
            {caseData?.is_military_service_member !== null && caseData?.is_military_service_member !== undefined ? (
              <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
            ) : (
              <Circle className="h-4 w-4 text-muted-foreground/50 mt-0.5 shrink-0" />
            )}
            <div>
              <div className="text-sm text-muted-foreground">Military Service</div>
              {caseData?.is_military_service_member ? (
                <div>
                  <Badge variant="default">Active Service Member</Badge>
                  {caseData?.military_branch && (
                    <div className="text-sm mt-1">{caseData.military_branch}</div>
                  )}
                </div>
              ) : caseData?.is_military_service_member === false ? (
                <div className="font-medium">Not a service member</div>
              ) : (
                <div className="font-medium text-muted-foreground/50 italic">Not found</div>
              )}
            </div>
          </div>

          {/* Email Patterns */}
          <div className="flex items-start gap-2">
            {emailPatterns.length > 0 ? (
              <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
            ) : (
              <Circle className="h-4 w-4 text-muted-foreground/50 mt-0.5 shrink-0" />
            )}
            <div>
              <div className="text-sm text-muted-foreground">Email Patterns</div>
              {emailPatterns.length > 0 ? (
                <div className="flex flex-wrap gap-1 mt-1">
                  {emailPatterns.map((email: string, idx: number) => (
                    <Badge key={idx} variant="outline" className="text-xs font-mono">
                      {email}
                    </Badge>
                  ))}
                </div>
              ) : (
                <div className="font-medium text-muted-foreground/50 italic">Not found</div>
              )}
            </div>
          </div>

          {/* Phone Patterns */}
          <div className="flex items-start gap-2">
            {phonePatterns.length > 0 ? (
              <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
            ) : (
              <Circle className="h-4 w-4 text-muted-foreground/50 mt-0.5 shrink-0" />
            )}
            <div>
              <div className="text-sm text-muted-foreground">Phone Patterns</div>
              {phonePatterns.length > 0 ? (
                <div className="flex flex-wrap gap-1 mt-1">
                  {phonePatterns.map((phone: string, idx: number) => (
                    <Badge key={idx} variant="outline" className="text-xs font-mono">
                      {phone}
                    </Badge>
                  ))}
                </div>
              ) : (
                <div className="font-medium text-muted-foreground/50 italic">Not found</div>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
