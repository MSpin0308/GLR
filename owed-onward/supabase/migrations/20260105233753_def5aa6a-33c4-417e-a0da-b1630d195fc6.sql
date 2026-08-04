-- Add missing enum value used by batch contract generation
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public' AND t.typname = 'document_type'
  ) THEN
    RAISE EXCEPTION 'Enum type public.document_type does not exist';
  END IF;
END $$;

ALTER TYPE public.document_type ADD VALUE IF NOT EXISTS 'batch_contract';
