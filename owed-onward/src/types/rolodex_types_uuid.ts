// Rolodex TypeScript type definitions

export type OrgType = "employer" | "bank" | "court" | "clerk" | "sheriff" | "process_server" | "agency" | "other";

export interface RolodexJurisdiction {
  id: string;
  state: string | null;
  county: string | null;
  city: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface RolodexOrganization {
  id: string;
  legal_name: string;
  display_name: string | null;
  org_type: OrgType;
  ein: string | null;
  website: string | null;
  notes: string | null;
  jurisdiction_id: string | null;
  data_quality_score: number;
  created_at: string;
  updated_at: string;
  contact_methods?: RolodexContactMethod[];
  jurisdiction?: RolodexJurisdiction | null;
}

export interface RolodexContactMethod {
  id: string;
  owner_type: "organization" | "person" | "department";
  owner_id: string;
  method_type: "address" | "phone" | "email" | "fax" | "portal";
  value: string | null;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  state: string | null;
  postal: string | null;
  country: string | null;
  is_primary: boolean;
  last_verified_at: string | null;
  verification_source: string | null;
  created_at: string;
  updated_at: string;
}

export interface RolodexContact {
  id: string;
  organization_id: string;
  department_id: string | null;
  full_name: string;
  title: string | null;
  preferred_channel: string;
  dnc: boolean;
  notes: string | null;
  data_quality_score: number;
  created_at: string;
  updated_at: string;
}

export interface RolodexDepartment {
  id: string;
  organization_id: string;
  name: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface AutocompleteResult extends RolodexOrganization {
  label: string;
  match_score?: number;
  tags?: string[];
}
