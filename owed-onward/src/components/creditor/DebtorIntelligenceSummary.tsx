import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  Home, 
  Briefcase, 
  Car, 
  Users, 
  Building, 
  Gavel,
  CheckCircle2,
  XCircle,
  HelpCircle
} from "lucide-react";

interface CaseData {
  debtor_name: string;
  [key: string]: any;
}

interface ProfileData {
  approximate_age?: number | null;
  gender?: string | null;
  aliases?: string[] | null;
  is_married?: boolean | null;
  spouse_name?: string | null;
  is_divorced?: boolean | null;
  divorce_when?: string | null;
  divorce_state?: string | null;
  owns_home?: boolean | null;
  home_address?: string | null;
  home_value_estimate?: number | null;
  rents_home?: boolean | null;
  rents_apartment?: boolean | null;
  apartment_address?: string | null;
  lives_out_of_state?: boolean | null;
  out_of_state_location?: string | null;
  is_employed?: boolean | null;
  employer_name?: string | null;
  employer_occupation?: string | null;
  is_self_employed?: boolean | null;
  self_employed_occupation?: string | null;
  is_unemployed?: boolean | null;
  last_known_employer?: string | null;
  owns_car?: boolean | null;
  car_year?: string | null;
  car_make?: string | null;
  car_model?: string | null;
  owns_additional_cars?: boolean | null;
  additional_cars_description?: string | null;
  owns_boat?: boolean | null;
  boat_description?: string | null;
  owns_real_estate?: boolean | null;
  real_estate_description?: string | null;
  owns_rental_property?: boolean | null;
  rental_address?: string | null;
  rental_property_description?: string | null;
  is_business_partner?: boolean | null;
  business_partner_description?: string | null;
  doing_business_as?: string | null;
  is_incorporated?: boolean | null;
  is_military?: boolean | null;
  is_fugitive?: boolean | null;
  has_filed_bankruptcy?: boolean | null;
  intends_to_file_bankruptcy?: boolean | null;
  prior_liens_description?: string | null;
  prior_garnishments_description?: string | null;
  has_written_check?: boolean | null;
  has_judgments_against_others?: boolean | null;
  additional_notes?: string | null;
  [key: string]: any;
}

interface DebtorIntelligenceSummaryProps {
  caseInfo: CaseData;
  profileData: ProfileData | null | undefined;
}

const BooleanBadge = ({ value }: { value: boolean | null | undefined }) => {
  if (value === true) return <Badge variant="default" className="gap-1"><CheckCircle2 className="h-3 w-3" />Yes</Badge>;
  if (value === false) return <Badge variant="outline" className="gap-1"><XCircle className="h-3 w-3" />No</Badge>;
  return <Badge variant="secondary" className="gap-1"><HelpCircle className="h-3 w-3" />Unknown</Badge>;
};

export function DebtorIntelligenceSummary({ caseInfo, profileData }: DebtorIntelligenceSummaryProps) {
  if (!profileData) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Profile Summary</CardTitle>
          <CardDescription>No debtor profile worksheet data available</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            The creditor did not complete the optional debtor profile worksheet when submitting this case.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {/* Basic Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Users className="h-5 w-5" />
            Basic Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-2 text-sm">
            <span className="text-muted-foreground">Full Name:</span>
            <span className="font-medium">{caseInfo.debtor_name}</span>
            
            {profileData.approximate_age && (
              <>
                <span className="text-muted-foreground">Approx. Age:</span>
                <span className="font-medium">{profileData.approximate_age} years</span>
              </>
            )}
            
            {profileData.gender && (
              <>
                <span className="text-muted-foreground">Gender:</span>
                <span className="font-medium capitalize">{profileData.gender}</span>
              </>
            )}
            
            {profileData.aliases && profileData.aliases.length > 0 && (
              <>
                <span className="text-muted-foreground">Aliases:</span>
                <span className="font-medium">{profileData.aliases.join(", ")}</span>
              </>
            )}
          </div>

          {profileData.is_married && (
            <>
              <Separator />
              <div>
                <p className="text-sm font-medium mb-1">Marital Status</p>
                <div className="flex items-center gap-2 flex-wrap">
                  <BooleanBadge value={profileData.is_married} />
                  {profileData.spouse_name && (
                    <span className="text-sm">Spouse: {profileData.spouse_name}</span>
                  )}
                </div>
              </div>
            </>
          )}
          
          {profileData.is_divorced && (
            <>
              <Separator />
              <div className="space-y-1">
                <p className="text-sm font-medium">Divorce Information</p>
                <div className="text-sm text-muted-foreground">
                  {profileData.divorce_when && <p>When: {profileData.divorce_when}</p>}
                  {profileData.divorce_state && <p>State: {profileData.divorce_state}</p>}
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Living Situation */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Home className="h-5 w-5" />
            Living Situation
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm text-muted-foreground">Owns Home:</span>
            <BooleanBadge value={profileData.owns_home} />
          </div>
          
          {profileData.owns_home && profileData.home_address && (
            <div className="text-sm">
              <p className="font-medium">Home Address:</p>
              <p className="text-muted-foreground">{profileData.home_address}</p>
              {profileData.home_value_estimate && (
                <p className="text-muted-foreground mt-1">
                  Estimated Value: ${profileData.home_value_estimate.toLocaleString()}
                </p>
              )}
            </div>
          )}

          <Separator />
          
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Rents Home:</span>
              <BooleanBadge value={profileData.rents_home} />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Rents Apartment:</span>
              <BooleanBadge value={profileData.rents_apartment} />
            </div>
          </div>

          {profileData.rents_apartment && profileData.apartment_address && (
            <div className="text-sm">
              <p className="text-muted-foreground">{profileData.apartment_address}</p>
            </div>
          )}

          {profileData.lives_out_of_state && (
            <>
              <Separator />
              <div className="text-sm">
                <Badge variant="destructive">Lives Out of State</Badge>
                {profileData.out_of_state_location && (
                  <p className="text-muted-foreground mt-2">Location: {profileData.out_of_state_location}</p>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Employment */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Briefcase className="h-5 w-5" />
            Employment
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm text-muted-foreground">Employed:</span>
            <BooleanBadge value={profileData.is_employed} />
          </div>

          {profileData.is_employed && (
            <div className="text-sm space-y-1">
              {profileData.employer_name && (
                <p><span className="font-medium">Employer:</span> {profileData.employer_name}</p>
              )}
              {profileData.employer_occupation && (
                <p><span className="font-medium">Occupation:</span> {profileData.employer_occupation}</p>
              )}
            </div>
          )}

          <Separator />

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Self-Employed:</span>
              <BooleanBadge value={profileData.is_self_employed} />
            </div>
            {profileData.is_self_employed && profileData.self_employed_occupation && (
              <p className="text-sm text-muted-foreground">{profileData.self_employed_occupation}</p>
            )}
          </div>

          <Separator />

          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Unemployed:</span>
            <BooleanBadge value={profileData.is_unemployed} />
          </div>

          {profileData.last_known_employer && (
            <div className="text-sm">
              <p className="font-medium">Last Known Employer:</p>
              <p className="text-muted-foreground">{profileData.last_known_employer}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Assets */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Car className="h-5 w-5" />
            Assets
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm text-muted-foreground">Owns Car:</span>
              <BooleanBadge value={profileData.owns_car} />
            </div>
            {profileData.owns_car && (
              <div className="text-sm text-muted-foreground">
                {profileData.car_year} {profileData.car_make} {profileData.car_model}
              </div>
            )}
          </div>

          {profileData.owns_additional_cars && (
            <>
              <Separator />
              <div className="text-sm">
                <Badge>Multiple Vehicles</Badge>
                {profileData.additional_cars_description && (
                  <p className="text-muted-foreground mt-2">{profileData.additional_cars_description}</p>
                )}
              </div>
            </>
          )}

          {profileData.owns_boat && (
            <>
              <Separator />
              <div className="text-sm">
                <Badge>Owns Boat</Badge>
                {profileData.boat_description && (
                  <p className="text-muted-foreground mt-2">{profileData.boat_description}</p>
                )}
              </div>
            </>
          )}

          {profileData.owns_real_estate && (
            <>
              <Separator />
              <div className="text-sm">
                <Badge variant="default">Real Estate Owner</Badge>
                {profileData.real_estate_description && (
                  <p className="text-muted-foreground mt-2">{profileData.real_estate_description}</p>
                )}
              </div>
            </>
          )}

          {profileData.owns_rental_property && (
            <>
              <Separator />
              <div className="text-sm">
                <Badge variant="default">Rental Property Owner</Badge>
                {profileData.rental_address && (
                  <p className="text-muted-foreground mt-2">{profileData.rental_address}</p>
                )}
                {profileData.rental_property_description && (
                  <p className="text-muted-foreground mt-1">{profileData.rental_property_description}</p>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Business & Legal */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Building className="h-5 w-5" />
            Business Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Business Partner:</span>
              <BooleanBadge value={profileData.is_business_partner} />
            </div>
            {profileData.is_business_partner && profileData.business_partner_description && (
              <p className="text-sm text-muted-foreground">{profileData.business_partner_description}</p>
            )}
          </div>

          {profileData.doing_business_as && (
            <>
              <Separator />
              <div className="text-sm">
                <p className="font-medium">DBA:</p>
                <p className="text-muted-foreground">{profileData.doing_business_as}</p>
              </div>
            </>
          )}

          <Separator />

          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Incorporated:</span>
            <BooleanBadge value={profileData.is_incorporated} />
          </div>

          <Separator />

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Is Military:</span>
              <BooleanBadge value={profileData.is_military} />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Is Fugitive:</span>
              <BooleanBadge value={profileData.is_fugitive} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bankruptcy & Enforcement */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Gavel className="h-5 w-5" />
            Legal & Enforcement
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Filed Bankruptcy:</span>
              <BooleanBadge value={profileData.has_filed_bankruptcy} />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Intends to File:</span>
              <BooleanBadge value={profileData.intends_to_file_bankruptcy} />
            </div>
          </div>

          {profileData.prior_liens_description && (
            <>
              <Separator />
              <div className="text-sm">
                <p className="font-medium">Prior Liens:</p>
                <p className="text-muted-foreground">{profileData.prior_liens_description}</p>
              </div>
            </>
          )}

          {profileData.prior_garnishments_description && (
            <>
              <Separator />
              <div className="text-sm">
                <p className="font-medium">Prior Garnishments:</p>
                <p className="text-muted-foreground">{profileData.prior_garnishments_description}</p>
              </div>
            </>
          )}

          <Separator />

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Has Written Check:</span>
              <BooleanBadge value={profileData.has_written_check} />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Has Judgments vs Others:</span>
              <BooleanBadge value={profileData.has_judgments_against_others} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Additional Notes */}
      {profileData.additional_notes && (
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Additional Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">
              {profileData.additional_notes}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
