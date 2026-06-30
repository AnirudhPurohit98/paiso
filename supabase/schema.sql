-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- PROFILES (extends auth.users)
-- ============================================================
CREATE TABLE profiles (
  id          UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email       TEXT NOT NULL,
  full_name   TEXT NOT NULL DEFAULT '',
  avatar_url  TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- GROUPS
-- ============================================================
CREATE TABLE groups (
  id          UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name        TEXT NOT NULL,
  description TEXT,
  created_by  UUID REFERENCES profiles(id) NOT NULL,
  currency    TEXT NOT NULL DEFAULT 'USD',
  type        TEXT NOT NULL DEFAULT 'group' CHECK (type IN ('group', 'direct')),
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- GROUP MEMBERS
-- ============================================================
CREATE TABLE group_members (
  id        UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  group_id  UUID REFERENCES groups(id) ON DELETE CASCADE NOT NULL,
  user_id   UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  role      TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(group_id, user_id)
);

-- ============================================================
-- RECURRING EXPENSES (declared before expenses for FK)
-- ============================================================
CREATE TABLE recurring_expenses (
  id              UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  group_id        UUID REFERENCES groups(id) ON DELETE CASCADE NOT NULL,
  title           TEXT NOT NULL,
  amount          DECIMAL(12, 2) NOT NULL CHECK (amount > 0),
  currency        TEXT NOT NULL DEFAULT 'USD',
  paid_by         UUID REFERENCES profiles(id) NOT NULL,
  split_type      TEXT NOT NULL CHECK (split_type IN ('equal', 'exact', 'percentage', 'shares')),
  frequency       TEXT NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly', 'yearly')),
  day_of_month    INTEGER CHECK (day_of_month BETWEEN 1 AND 31),
  day_of_week     INTEGER CHECK (day_of_week BETWEEN 0 AND 6),
  next_occurrence DATE NOT NULL,
  is_active       BOOLEAN DEFAULT TRUE,
  notes           TEXT,
  created_by      UUID REFERENCES profiles(id) NOT NULL,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- EXPENSES
-- ============================================================
CREATE TABLE expenses (
  id           UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  group_id     UUID REFERENCES groups(id) ON DELETE CASCADE NOT NULL,
  title        TEXT NOT NULL,
  amount       DECIMAL(12, 2) NOT NULL CHECK (amount > 0),
  currency     TEXT NOT NULL DEFAULT 'USD',
  paid_by      UUID REFERENCES profiles(id) NOT NULL,
  split_type   TEXT NOT NULL CHECK (split_type IN ('equal', 'exact', 'percentage', 'shares')),
  category     TEXT NOT NULL DEFAULT 'other' CHECK (category IN ('food','travel','transport','groceries','entertainment','utilities','rent','health','shopping','other')),
  date         DATE NOT NULL DEFAULT CURRENT_DATE,
  notes        TEXT,
  created_by   UUID REFERENCES profiles(id) NOT NULL,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW(),
  is_recurring BOOLEAN DEFAULT FALSE,
  recurring_id UUID REFERENCES recurring_expenses(id) ON DELETE SET NULL
);

-- ============================================================
-- EXPENSE SPLITS
-- ============================================================
CREATE TABLE expense_splits (
  id         UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  expense_id UUID REFERENCES expenses(id) ON DELETE CASCADE NOT NULL,
  user_id    UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  amount     DECIMAL(12, 2) NOT NULL,
  shares     INTEGER,
  percentage DECIMAL(5, 2),
  UNIQUE(expense_id, user_id)
);

-- ============================================================
-- SETTLEMENTS
-- ============================================================
CREATE TABLE settlements (
  id         UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  group_id   UUID REFERENCES groups(id) ON DELETE CASCADE NOT NULL,
  paid_by    UUID REFERENCES profiles(id) NOT NULL,
  paid_to    UUID REFERENCES profiles(id) NOT NULL,
  amount     DECIMAL(12, 2) NOT NULL CHECK (amount > 0),
  currency   TEXT NOT NULL DEFAULT 'USD',
  date       DATE NOT NULL DEFAULT CURRENT_DATE,
  notes      TEXT,
  created_by UUID REFERENCES profiles(id) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- INVITES
-- ============================================================
CREATE TABLE invites (
  id            UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  group_id      UUID REFERENCES groups(id) ON DELETE CASCADE NOT NULL,
  invited_by    UUID REFERENCES profiles(id) NOT NULL,
  invitee_email TEXT NOT NULL,
  invitee_id    UUID REFERENCES profiles(id),
  status        TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(group_id, invitee_email)
);

-- ============================================================
-- ACTIVITY LOG
-- ============================================================
CREATE TABLE activity_log (
  id            UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  group_id      UUID REFERENCES groups(id) ON DELETE CASCADE NOT NULL,
  user_id       UUID REFERENCES profiles(id) NOT NULL,
  activity_type TEXT NOT NULL,
  metadata      JSONB DEFAULT '{}',
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TRIGGERS
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_expenses_updated_at
  BEFORE UPDATE ON expenses
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Auto-create profile on user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$ language 'plpgsql' SECURITY DEFINER SET search_path = public;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE profiles          ENABLE ROW LEVEL SECURITY;
ALTER TABLE groups            ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_members     ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses          ENABLE ROW LEVEL SECURITY;
ALTER TABLE expense_splits    ENABLE ROW LEVEL SECURITY;
ALTER TABLE settlements       ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log      ENABLE ROW LEVEL SECURITY;
ALTER TABLE recurring_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE invites            ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- HELPER FUNCTIONS (SECURITY DEFINER to avoid RLS recursion)
-- ============================================================
CREATE OR REPLACE FUNCTION public.is_group_member(gid UUID)
RETURNS BOOLEAN LANGUAGE SQL SECURITY DEFINER STABLE SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.group_members WHERE group_id = gid AND user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_group_admin(gid UUID)
RETURNS BOOLEAN LANGUAGE SQL SECURITY DEFINER STABLE SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.group_members WHERE group_id = gid AND user_id = auth.uid() AND role = 'admin'
  );
$$;

-- Profiles
CREATE POLICY "profiles_select_all" ON profiles FOR SELECT USING (true);
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE USING (auth.uid() = id);

-- Groups
CREATE POLICY "groups_select_member" ON groups FOR SELECT USING (created_by = auth.uid() OR public.is_group_member(id));
CREATE POLICY "groups_insert_auth"   ON groups FOR INSERT WITH CHECK (auth.uid() = created_by);
CREATE POLICY "groups_update_admin"  ON groups FOR UPDATE USING (public.is_group_admin(id));

-- Group Members
CREATE POLICY "gm_select_member"        ON group_members FOR SELECT USING (public.is_group_member(group_id));
CREATE POLICY "gm_insert_admin_or_self" ON group_members FOR INSERT WITH CHECK (auth.uid() = user_id OR public.is_group_admin(group_id));
CREATE POLICY "gm_delete_self_or_admin" ON group_members FOR DELETE USING (user_id = auth.uid() OR public.is_group_admin(group_id));

-- Expenses
CREATE POLICY "expenses_select_member"          ON expenses FOR SELECT USING (public.is_group_member(group_id));
CREATE POLICY "expenses_insert_member"          ON expenses FOR INSERT WITH CHECK (public.is_group_member(group_id) AND auth.uid() = created_by);
CREATE POLICY "expenses_update_member"          ON expenses FOR UPDATE USING (public.is_group_member(group_id));
CREATE POLICY "expenses_delete_creator_or_admin" ON expenses FOR DELETE USING (created_by = auth.uid() OR public.is_group_admin(group_id));

-- Expense Splits
CREATE POLICY "splits_select_member" ON expense_splits FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.expenses e WHERE e.id = expense_id AND public.is_group_member(e.group_id))
);
CREATE POLICY "splits_insert_member" ON expense_splits FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.expenses e WHERE e.id = expense_id AND public.is_group_member(e.group_id))
);
CREATE POLICY "splits_delete_member" ON expense_splits FOR DELETE USING (
  EXISTS (SELECT 1 FROM public.expenses e WHERE e.id = expense_id AND public.is_group_member(e.group_id))
);

-- Settlements
CREATE POLICY "settlements_select_member" ON settlements FOR SELECT USING (public.is_group_member(group_id));
CREATE POLICY "settlements_insert_member" ON settlements FOR INSERT WITH CHECK (public.is_group_member(group_id) AND auth.uid() = created_by);

-- Activity Log
CREATE POLICY "activity_select_member" ON activity_log FOR SELECT USING (public.is_group_member(group_id));
CREATE POLICY "activity_insert_member" ON activity_log FOR INSERT WITH CHECK (public.is_group_member(group_id));

-- Recurring Expenses
CREATE POLICY "recurring_select_member" ON recurring_expenses FOR SELECT USING (public.is_group_member(group_id));
CREATE POLICY "recurring_insert_member" ON recurring_expenses FOR INSERT WITH CHECK (public.is_group_member(group_id));
CREATE POLICY "recurring_update_member" ON recurring_expenses FOR UPDATE USING (public.is_group_member(group_id));
CREATE POLICY "recurring_delete_creator" ON recurring_expenses FOR DELETE USING (created_by = auth.uid() OR public.is_group_admin(group_id));

-- Invites
CREATE POLICY "invites_select" ON invites FOR SELECT USING (
  invitee_id = auth.uid()
  OR invited_by = auth.uid()
  OR public.is_group_member(group_id)
);
CREATE POLICY "invites_insert" ON invites FOR INSERT WITH CHECK (
  public.is_group_member(group_id) AND invited_by = auth.uid()
);
CREATE POLICY "invites_update" ON invites FOR UPDATE USING (
  invitee_id = auth.uid()
);
CREATE POLICY "invites_delete" ON invites FOR DELETE USING (
  invited_by = auth.uid() OR public.is_group_admin(group_id)
);
