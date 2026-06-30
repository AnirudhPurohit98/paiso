-- Add type column to groups to distinguish regular groups from direct (friend) expenses
ALTER TABLE groups ADD COLUMN type TEXT NOT NULL DEFAULT 'group' CHECK (type IN ('group', 'direct'));
