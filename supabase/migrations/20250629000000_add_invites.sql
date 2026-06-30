-- Invites table for group membership flow
CREATE TABLE IF NOT EXISTS invites (
  id            UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id      UUID REFERENCES groups(id) ON DELETE CASCADE NOT NULL,
  invited_by    UUID REFERENCES profiles(id) NOT NULL,
  invitee_email TEXT NOT NULL,
  invitee_id    UUID REFERENCES profiles(id),
  status        TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(group_id, invitee_email)
);

ALTER TABLE invites ENABLE ROW LEVEL SECURITY;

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
