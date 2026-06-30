ALTER TABLE expenses
  ADD COLUMN category TEXT NOT NULL DEFAULT 'other'
    CHECK (category IN ('food','travel','transport','groceries','entertainment','utilities','rent','health','shopping','other'));
