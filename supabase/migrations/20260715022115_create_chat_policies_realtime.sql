/*
# SmartChat RLS Policies + Realtime

Enables Row Level Security and creates CRUD policies for all chat tables.
Also adds tables to the supabase_realtime publication for live updates.

## Policies

- profiles: SELECT all (for user search), INSERT/UPDATE own only
- chats: SELECT if member, INSERT if creator
- chat_members: SELECT if member of same chat, INSERT/UPDATE own row
- messages: SELECT/INSERT if chat member
- typing_status: SELECT if member, INSERT/UPDATE own row
*/

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE typing_status ENABLE ROW LEVEL SECURITY;

-- PROFILES policies
DROP POLICY IF EXISTS "profiles_select_all" ON profiles;
CREATE POLICY "profiles_select_all" ON profiles FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "profiles_insert_own" ON profiles;
CREATE POLICY "profiles_insert_own" ON profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- CHATS policies
DROP POLICY IF EXISTS "chats_select_member" ON chats;
CREATE POLICY "chats_select_member" ON chats FOR SELECT
  TO authenticated
  USING (EXISTS (SELECT 1 FROM chat_members WHERE chat_members.chat_id = chats.id AND chat_members.user_id = auth.uid()));

DROP POLICY IF EXISTS "chats_insert_own" ON chats;
CREATE POLICY "chats_insert_own" ON chats FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = created_by);

-- CHAT_MEMBERS policies
DROP POLICY IF EXISTS "chat_members_select_member" ON chat_members;
CREATE POLICY "chat_members_select_member" ON chat_members FOR SELECT
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM chat_members cm WHERE cm.chat_id = chat_members.chat_id AND cm.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "chat_members_insert_own" ON chat_members;
CREATE POLICY "chat_members_insert_own" ON chat_members FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "chat_members_update_own" ON chat_members;
CREATE POLICY "chat_members_update_own" ON chat_members FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- MESSAGES policies
DROP POLICY IF EXISTS "messages_select_member" ON messages;
CREATE POLICY "messages_select_member" ON messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM chat_members WHERE chat_members.chat_id = messages.chat_id AND chat_members.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "messages_insert_member" ON messages;
CREATE POLICY "messages_insert_member" ON messages FOR INSERT
  TO authenticated WITH CHECK (
    auth.uid() = sender_id
    AND EXISTS (SELECT 1 FROM chat_members WHERE chat_members.chat_id = messages.chat_id AND chat_members.user_id = auth.uid())
  );

-- TYPING_STATUS policies
DROP POLICY IF EXISTS "typing_select_member" ON typing_status;
CREATE POLICY "typing_select_member" ON typing_status FOR SELECT
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM chat_members WHERE chat_members.chat_id = typing_status.chat_id AND chat_members.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "typing_upsert_own" ON typing_status;
CREATE POLICY "typing_upsert_own" ON typing_status FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "typing_update_own" ON typing_status;
CREATE POLICY "typing_update_own" ON typing_status FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Enable realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
ALTER PUBLICATION supabase_realtime ADD TABLE chat_members;
ALTER PUBLICATION supabase_realtime ADD TABLE typing_status;
ALTER PUBLICATION supabase_realtime ADD TABLE profiles;