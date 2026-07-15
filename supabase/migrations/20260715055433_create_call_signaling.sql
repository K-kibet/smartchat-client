/*
# Call signaling table for WebRTC voice/video calls

Creates a `call_signals` table for exchanging WebRTC signaling data
(offers, answers, ICE candidates, call requests, rejections, and ends)
between users via Supabase Realtime.
*/

CREATE TABLE IF NOT EXISTS call_signals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id uuid NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  caller_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  callee_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type text NOT NULL,
  payload jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_call_signals_chat ON call_signals (chat_id, created_at);

ALTER TABLE call_signals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "call_signals_select_participant" ON call_signals;
CREATE POLICY "call_signals_select_participant" ON call_signals FOR SELECT
  TO authenticated
  USING (auth.uid() = caller_id OR auth.uid() = callee_id);

DROP POLICY IF EXISTS "call_signals_insert_participant" ON call_signals;
CREATE POLICY "call_signals_insert_participant" ON call_signals FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = caller_id OR auth.uid() = callee_id);

DROP POLICY IF EXISTS "call_signals_delete_participant" ON call_signals;
CREATE POLICY "call_signals_delete_participant" ON call_signals FOR DELETE
  TO authenticated
  USING (auth.uid() = caller_id OR auth.uid() = callee_id);

ALTER PUBLICATION supabase_realtime ADD TABLE call_signals;