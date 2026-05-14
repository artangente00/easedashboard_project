-- ============================================
-- Add Audit Entity Notes and Attachments
-- ============================================
-- Copy this entire file and paste into Supabase SQL Editor

CREATE TABLE IF NOT EXISTS audit_entity_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  entity_id UUID NOT NULL REFERENCES audit_entities(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_entity_notes_client_id ON audit_entity_notes(client_id);
CREATE INDEX IF NOT EXISTS idx_audit_entity_notes_entity_id ON audit_entity_notes(entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_entity_notes_author_id ON audit_entity_notes(author_id);
CREATE INDEX IF NOT EXISTS idx_audit_entity_notes_created_at ON audit_entity_notes(created_at);

CREATE TABLE IF NOT EXISTS audit_entity_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  entity_id UUID NOT NULL REFERENCES audit_entities(id) ON DELETE CASCADE,
  uploaded_by_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_size INTEGER,
  file_type TEXT,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_entity_attachments_client_id ON audit_entity_attachments(client_id);
CREATE INDEX IF NOT EXISTS idx_audit_entity_attachments_entity_id ON audit_entity_attachments(entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_entity_attachments_uploaded_by_id ON audit_entity_attachments(uploaded_by_id);

DROP TRIGGER IF EXISTS update_audit_entity_notes_updated_at ON audit_entity_notes;
CREATE TRIGGER update_audit_entity_notes_updated_at 
  BEFORE UPDATE ON audit_entity_notes
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

