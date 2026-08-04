-- Add comprehensive debtor intelligence fields to cases table
-- Section 1: Extended Identity Fields
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_name_suffix text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_maiden_name text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_former_names text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_nicknames text;

-- Section 2: Extended Address Intelligence
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_po_boxes text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS cities_debtor_travels_works text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS known_landlord_names text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS service_of_process_address text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS original_contract_address text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS address_ownership_history jsonb DEFAULT '[]'::jsonb;

-- Section 3: Extended Employment Intelligence
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS employment_dates_approximate text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_industry text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_certifications text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_work_schedule text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS is_gig_worker boolean DEFAULT false;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_work_locations text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_coworker_names text;

-- Section 5: Extended Vehicle Intelligence
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS vehicle_color text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS recreational_vehicles text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS commercial_vehicles text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS drives_for_work boolean DEFAULT false;

-- Section 6: Financial/Banking Intelligence
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS payment_app_usernames text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS bounced_check_bank text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS receives_government_benefits boolean DEFAULT false;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS direct_deposit_bank text;

-- Section 8: Extended Relationship Intelligence
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_ex_spouse_name text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS loan_cosigners text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS property_coowners text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_parents_names text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_adult_children text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_roommates text;

-- Section 9: Behavioral Intelligence
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS known_hobbies text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS favorite_locations text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS organizations_churches text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS children_schools text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS known_travel_patterns text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS gym_memberships text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS uniform_description text;

-- Section 10: Legal History Intelligence
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS bankruptcy_chapter text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS bankruptcy_case_number text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS employed_at_judgment_time boolean;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS successfully_served_address text;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_appeared_in_court boolean;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS used_different_names_contracts boolean;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS debtor_moved_out_of_country boolean DEFAULT false;
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS known_major_life_events text;