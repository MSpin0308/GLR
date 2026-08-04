-- Link letter sequences to appropriate document templates

-- Initial Demand - Case Active → Business Demand Letter
UPDATE public.letter_sequences
SET template_id = '44c855ff-390c-4146-b88b-cc96a36b0e4c'
WHERE name = 'Initial Demand - Case Active';

-- First Reminder - 30 Days → Debtor Notification Letter 1
UPDATE public.letter_sequences
SET template_id = '5020e72a-53d9-4376-a0a0-2f1621f32740'
WHERE name = 'First Reminder - 30 Days';

-- Second Reminder - 60 Days → Debtor Notification Letter 2
UPDATE public.letter_sequences
SET template_id = '8e2bde2a-28a4-44a0-aa14-fac57d12fd78'
WHERE name = 'Second Reminder - 60 Days';

-- Final Notice - 90 Days → Levy Notice (30-Day Warning)
UPDATE public.letter_sequences
SET template_id = '15fa70f3-9b47-4e1a-9535-9fb567c5f4c5'
WHERE name = 'Final Notice - 90 Days';

-- Enforcement Notice → Garnishment Non-Compliance Letter
UPDATE public.letter_sequences
SET template_id = 'dde4387b-318a-4e3f-b1d5-841e786d271f'
WHERE name = 'Enforcement Notice';

-- Payment Arrangement Follow-up → Payment Plan Agreement Letter
UPDATE public.letter_sequences
SET template_id = 'dcf09580-bda0-4092-b849-3eec7b303fe9'
WHERE name = 'Payment Arrangement Follow-up';