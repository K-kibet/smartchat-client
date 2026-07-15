/*
# Create storage bucket for chat images

Creates a public storage bucket called `chat-images` for storing images
shared in chat messages. The bucket is public so message image URLs are
accessible without authentication headers.
*/

INSERT INTO storage.buckets (id, name, public)
VALUES ('chat-images', 'chat-images', true)
ON CONFLICT (id) DO NOTHING;

-- Allow anyone to read (public bucket)
DROP POLICY IF EXISTS "Public read access for chat-images" ON storage.objects;
CREATE POLICY "Public read access for chat-images"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'chat-images');

-- Allow authenticated users to upload
DROP POLICY IF EXISTS "Authenticated upload for chat-images" ON storage.objects;
CREATE POLICY "Authenticated upload for chat-images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'chat-images');