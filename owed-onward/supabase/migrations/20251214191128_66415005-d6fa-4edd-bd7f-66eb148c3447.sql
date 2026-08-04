-- Add 'pending_contract' to account_status enum for partner workflow
ALTER TYPE account_status ADD VALUE IF NOT EXISTS 'pending_contract';