-- Add foreign key constraint for submitted_by to reference profiles
ALTER TABLE case_batches 
ADD CONSTRAINT case_batches_submitted_by_fkey 
FOREIGN KEY (submitted_by) REFERENCES profiles(id);

-- Add foreign key constraint for reviewed_by to reference profiles  
ALTER TABLE case_batches 
ADD CONSTRAINT case_batches_reviewed_by_fkey 
FOREIGN KEY (reviewed_by) REFERENCES profiles(id);