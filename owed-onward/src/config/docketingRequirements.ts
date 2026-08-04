// State-specific docketing requirements
// This config drives the decision tree logic for determining where to docket

export interface DocketingRule {
  where_to_docket: DocketingLocation[];
  docket_before_garnishment: boolean;
  docket_before_bank_levy: boolean;
  docket_before_property_lien: boolean;
  docket_validity_years: number;
  docket_renewal_allowed: boolean;
  docket_fee_range: string;
  notes: string;
}

export interface DocketingLocation {
  type: 'county_of_judgment' | 'county_of_debtor_residence' | 'county_of_property' | 'county_of_employer' | 'county_of_bank';
  required: boolean;
  condition?: string;
  description: string;
}

export const docketingRequirements: Record<string, DocketingRule> = {
  MN: {
    where_to_docket: [
      {
        type: 'county_of_judgment',
        required: true,
        description: 'Docket in the county where the judgment was entered. Request writ from court administration where judgment is docketed. For wage levy, this is where you file - NOT the debtor residence county.'
      },
      {
        type: 'county_of_debtor_residence',
        required: false,
        condition: 'NOT_required_for_wages',
        description: 'NOT required for wage garnishment. Debtor residence county only matters for real estate liens, not wage levies.'
      },
      {
        type: 'county_of_property',
        required: true,
        condition: 'if_pursuing_real_estate_lien',
        description: 'Per Minn. Stat. § 550.07: Execution requiring delivery of real property must be issued to sheriff of county where property is situated AFTER judgment is docketed in that county.'
      },
      {
        type: 'county_of_employer',
        required: false,
        condition: 'writ_directed_to_employer_county_sheriff',
        description: 'The WRIT must be directed to the sheriff of the county where the EMPLOYER is located. You file in judgment county but the writ goes to employer county sheriff.'
      }
    ],
    docket_before_garnishment: true,
    docket_before_bank_levy: true,
    docket_before_property_lien: true,
    docket_validity_years: 10,
    docket_renewal_allowed: true,
    docket_fee_range: '$55 writ issuance + $40 transcript if moving counties',
    notes: 'TRACK 1 (Wage Levy via Sheriff): Docket first → serve debtor notice → wait 10/13 days → request writ from docketed county → writ directed to employer county sheriff. TRACK 2 (Garnishment Summons): Does not require filing summons with court upfront, but need valid judgment and will need writ to convert retained wages to payment. Per Minn. Stat. § 550.07: For wages (personal property/money), execution can be issued to sheriffs of ANY county from the district court where judgment was originally docketed.'
  },
  MI: {
    where_to_docket: [
      {
        type: 'county_of_judgment',
        required: true,
        description: 'Docket in the county where the judgment was entered'
      },
      {
        type: 'county_of_property',
        required: false,
        condition: 'if_pursuing_real_estate_lien',
        description: 'Record judgment lien in county where property is located'
      }
    ],
    docket_before_garnishment: false,
    docket_before_bank_levy: false,
    docket_before_property_lien: true,
    docket_validity_years: 10,
    docket_renewal_allowed: true,
    docket_fee_range: '$20-50',
    notes: 'Michigan allows garnishment without prior docketing in certain cases.'
  },
  IL: {
    where_to_docket: [
      {
        type: 'county_of_judgment',
        required: true,
        description: 'Docket in the county where the judgment was entered'
      },
      {
        type: 'county_of_debtor_residence',
        required: false,
        condition: 'if_different_from_judgment_county',
        description: 'Docket in the county where the debtor resides'
      }
    ],
    docket_before_garnishment: true,
    docket_before_bank_levy: true,
    docket_before_property_lien: true,
    docket_validity_years: 7,
    docket_renewal_allowed: true,
    docket_fee_range: '$35-75',
    notes: 'Illinois judgments can be revived within 7 years of entry.'
  },
  WI: {
    where_to_docket: [
      {
        type: 'county_of_judgment',
        required: true,
        description: 'Docket in the county where the judgment was entered'
      },
      {
        type: 'county_of_property',
        required: false,
        condition: 'if_pursuing_real_estate_lien',
        description: 'Record in county where property is located'
      }
    ],
    docket_before_garnishment: true,
    docket_before_bank_levy: true,
    docket_before_property_lien: true,
    docket_validity_years: 20,
    docket_renewal_allowed: true,
    docket_fee_range: '$15-35',
    notes: 'Wisconsin judgments are valid for 20 years with renewal option.'
  },
  IN: {
    where_to_docket: [
      {
        type: 'county_of_judgment',
        required: true,
        description: 'Docket in the county where the judgment was entered'
      },
      {
        type: 'county_of_property',
        required: false,
        condition: 'if_pursuing_real_estate_lien',
        description: 'Record abstract of judgment in county where property is located'
      }
    ],
    docket_before_garnishment: true,
    docket_before_bank_levy: true,
    docket_before_property_lien: true,
    docket_validity_years: 10,
    docket_renewal_allowed: true,
    docket_fee_range: '$25-50',
    notes: 'Indiana requires abstract of judgment for property liens.'
  }
};

// Helper functions
export function getDocketingRequirements(stateCode: string): DocketingRule | undefined {
  return docketingRequirements[stateCode];
}

export function getRequiredDocketingLocations(stateCode: string): DocketingLocation[] {
  const rule = docketingRequirements[stateCode];
  if (!rule) return [];
  return rule.where_to_docket.filter(loc => loc.required);
}

export function getConditionalDocketingLocations(stateCode: string): DocketingLocation[] {
  const rule = docketingRequirements[stateCode];
  if (!rule) return [];
  return rule.where_to_docket.filter(loc => !loc.required);
}

export function isDocketingRequiredForAction(stateCode: string, actionType: string): boolean {
  const rule = docketingRequirements[stateCode];
  if (!rule) return false;
  
  switch (actionType) {
    case 'wage_garnishment':
      return rule.docket_before_garnishment;
    case 'bank_levy':
      return rule.docket_before_bank_levy;
    case 'real_estate_lien':
    case 'property_levy':
      return rule.docket_before_property_lien;
    default:
      return false;
  }
}
