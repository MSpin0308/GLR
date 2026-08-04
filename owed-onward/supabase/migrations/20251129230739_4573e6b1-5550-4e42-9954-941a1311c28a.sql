-- Add opening_balance to transaction_type enum
ALTER TYPE transaction_type ADD VALUE IF NOT EXISTS 'opening_balance';