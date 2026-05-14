-- ============================================
-- COMPLIANCE HUDDLE MIGRATIONS - RUN ALL AT ONCE
-- ============================================
-- Copy and paste this entire file into Supabase SQL Editor and run it
-- This combines both migration files for easy execution
-- ============================================

-- ============================================
-- Migration 084: Compliance Huddle Tables
-- ============================================

CREATE TABLE IF NOT EXISTS "public"."compliance_huddle_meetings" (
  "id" TEXT NOT NULL,
  "client_id" UUID NOT NULL,
  "meeting_date" TIMESTAMPTZ(6) NOT NULL,
  "category" TEXT NOT NULL DEFAULT 'ad_hoc',
  "notes" TEXT,
  "fireflies_meeting_id" TEXT,
  "fireflies_meeting_url" TEXT,
  "created_at" TIMESTAMPTZ(6) DEFAULT now(),
  "updated_at" TIMESTAMPTZ(6) DEFAULT now(),
  CONSTRAINT "compliance_huddle_meetings_pkey" PRIMARY KEY ("id")
);

DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'compliance_huddle_meetings_client_id_fkey'
  ) THEN
    ALTER TABLE "public"."compliance_huddle_meetings"
    ADD CONSTRAINT "compliance_huddle_meetings_client_id_fkey" 
    FOREIGN KEY ("client_id") 
    REFERENCES "public"."clients"("id") 
    ON DELETE CASCADE 
    ON UPDATE NO ACTION;
  END IF;
END $$;

DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'compliance_huddle_meetings_fireflies_meeting_id_key'
  ) THEN
    ALTER TABLE "public"."compliance_huddle_meetings"
    ADD CONSTRAINT "compliance_huddle_meetings_fireflies_meeting_id_key" 
    UNIQUE ("fireflies_meeting_id");
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "idx_compliance_huddle_meetings_client_id" 
ON "public"."compliance_huddle_meetings"("client_id");

CREATE INDEX IF NOT EXISTS "idx_compliance_huddle_meetings_date" 
ON "public"."compliance_huddle_meetings"("meeting_date");

CREATE INDEX IF NOT EXISTS "idx_compliance_huddle_meetings_category" 
ON "public"."compliance_huddle_meetings"("category");

CREATE INDEX IF NOT EXISTS "idx_compliance_huddle_meetings_fireflies_id" 
ON "public"."compliance_huddle_meetings"("fireflies_meeting_id");

COMMENT ON TABLE "public"."compliance_huddle_meetings" IS 'Compliance Huddle meetings with agenda topics, action items, and linked compliance items';
COMMENT ON COLUMN "public"."compliance_huddle_meetings"."category" IS 'Meeting category: weekly, bi_weekly, monthly, or ad_hoc';
COMMENT ON COLUMN "public"."compliance_huddle_meetings"."fireflies_meeting_id" IS 'Fireflies.ai meeting ID for imported meetings';

-- Agenda Topics Table
CREATE TABLE IF NOT EXISTS "public"."compliance_huddle_agenda_topics" (
  "id" TEXT NOT NULL,
  "meeting_id" TEXT NOT NULL,
  "topic" TEXT NOT NULL,
  "order" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "compliance_huddle_agenda_topics_pkey" PRIMARY KEY ("id")
);

DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'compliance_huddle_agenda_topics_meeting_id_fkey'
  ) THEN
    ALTER TABLE "public"."compliance_huddle_agenda_topics"
    ADD CONSTRAINT "compliance_huddle_agenda_topics_meeting_id_fkey" 
    FOREIGN KEY ("meeting_id") 
    REFERENCES "public"."compliance_huddle_meetings"("id") 
    ON DELETE CASCADE 
    ON UPDATE NO ACTION;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "idx_compliance_huddle_agenda_topics_meeting_id" 
ON "public"."compliance_huddle_agenda_topics"("meeting_id");

COMMENT ON TABLE "public"."compliance_huddle_agenda_topics" IS 'Agenda topics for Compliance Huddle meetings';

-- Action Items Table
CREATE TABLE IF NOT EXISTS "public"."compliance_huddle_action_items" (
  "id" TEXT NOT NULL,
  "meeting_id" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "owner" TEXT NOT NULL,
  "due_date" TIMESTAMPTZ(6),
  "completed" BOOLEAN NOT NULL DEFAULT false,
  "completed_date" TIMESTAMPTZ(6),
  CONSTRAINT "compliance_huddle_action_items_pkey" PRIMARY KEY ("id")
);

DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'compliance_huddle_action_items_meeting_id_fkey'
  ) THEN
    ALTER TABLE "public"."compliance_huddle_action_items"
    ADD CONSTRAINT "compliance_huddle_action_items_meeting_id_fkey" 
    FOREIGN KEY ("meeting_id") 
    REFERENCES "public"."compliance_huddle_meetings"("id") 
    ON DELETE CASCADE 
    ON UPDATE NO ACTION;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "idx_compliance_huddle_action_items_meeting_id" 
ON "public"."compliance_huddle_action_items"("meeting_id");

CREATE INDEX IF NOT EXISTS "idx_compliance_huddle_action_items_completed" 
ON "public"."compliance_huddle_action_items"("completed");

COMMENT ON TABLE "public"."compliance_huddle_action_items" IS 'Action items tracked in Compliance Huddle meetings';

-- Linked Items Table
CREATE TABLE IF NOT EXISTS "public"."compliance_huddle_linked_items" (
  "id" TEXT NOT NULL,
  "meeting_id" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "item_id" TEXT NOT NULL,
  "item_name" TEXT NOT NULL,
  "item_description" TEXT,
  CONSTRAINT "compliance_huddle_linked_items_pkey" PRIMARY KEY ("id")
);

DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'compliance_huddle_linked_items_meeting_id_fkey'
  ) THEN
    ALTER TABLE "public"."compliance_huddle_linked_items"
    ADD CONSTRAINT "compliance_huddle_linked_items_meeting_id_fkey" 
    FOREIGN KEY ("meeting_id") 
    REFERENCES "public"."compliance_huddle_meetings"("id") 
    ON DELETE CASCADE 
    ON UPDATE NO ACTION;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "idx_compliance_huddle_linked_items_meeting_id" 
ON "public"."compliance_huddle_linked_items"("meeting_id");

CREATE INDEX IF NOT EXISTS "idx_compliance_huddle_linked_items_type" 
ON "public"."compliance_huddle_linked_items"("type");

COMMENT ON TABLE "public"."compliance_huddle_linked_items" IS 'Links between Compliance Huddle meetings and other compliance items (exams, policies, tasks, filings)';

-- Attachments Table
CREATE TABLE IF NOT EXISTS "public"."compliance_huddle_attachments" (
  "id" TEXT NOT NULL,
  "meeting_id" TEXT NOT NULL,
  "file_name" TEXT NOT NULL,
  "file_url" TEXT NOT NULL,
  "uploaded_at" TIMESTAMPTZ(6) DEFAULT now(),
  CONSTRAINT "compliance_huddle_attachments_pkey" PRIMARY KEY ("id")
);

DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'compliance_huddle_attachments_meeting_id_fkey'
  ) THEN
    ALTER TABLE "public"."compliance_huddle_attachments"
    ADD CONSTRAINT "compliance_huddle_attachments_meeting_id_fkey" 
    FOREIGN KEY ("meeting_id") 
    REFERENCES "public"."compliance_huddle_meetings"("id") 
    ON DELETE CASCADE 
    ON UPDATE NO ACTION;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "idx_compliance_huddle_attachments_meeting_id" 
ON "public"."compliance_huddle_attachments"("meeting_id");

COMMENT ON TABLE "public"."compliance_huddle_attachments" IS 'File attachments for Compliance Huddle meetings (stored in Supabase Storage)';

-- ============================================
-- Migration 085: Fireflies Unmatched Meetings
-- ============================================

CREATE TABLE IF NOT EXISTS "public"."fireflies_unmatched_meetings" (
  "id" TEXT NOT NULL,
  "fireflies_meeting_id" TEXT NOT NULL,
  "meeting_title" TEXT,
  "meeting_date" TIMESTAMPTZ(6) NOT NULL,
  "transcript_summary" TEXT NOT NULL,
  "participant_emails" TEXT[] DEFAULT '{}',
  "fireflies_meeting_url" TEXT,
  "raw_webhook_data" JSONB,
  "created_at" TIMESTAMPTZ(6) DEFAULT now(),
  "processed_at" TIMESTAMPTZ(6),
  CONSTRAINT "fireflies_unmatched_meetings_pkey" PRIMARY KEY ("id")
);

DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'fireflies_unmatched_meetings_fireflies_meeting_id_key'
  ) THEN
    ALTER TABLE "public"."fireflies_unmatched_meetings"
    ADD CONSTRAINT "fireflies_unmatched_meetings_fireflies_meeting_id_key" 
    UNIQUE ("fireflies_meeting_id");
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "idx_fireflies_unmatched_meetings_fireflies_id" 
ON "public"."fireflies_unmatched_meetings"("fireflies_meeting_id");

CREATE INDEX IF NOT EXISTS "idx_fireflies_unmatched_meetings_processed_at" 
ON "public"."fireflies_unmatched_meetings"("processed_at");

CREATE INDEX IF NOT EXISTS "idx_fireflies_unmatched_meetings_meeting_date" 
ON "public"."fireflies_unmatched_meetings"("meeting_date");

COMMENT ON TABLE "public"."fireflies_unmatched_meetings" IS 'Fireflies.ai meetings that could not be automatically matched to a client, awaiting manual review';

-- ============================================
-- Migration Complete!
-- ============================================
-- Next steps:
-- 1. Create the storage bucket: compliance-huddle-attachments (in Supabase Dashboard > Storage)
-- 2. Run the storage policies: supabase/storage/compliance-huddle-attachments-setup.sql
-- 3. Regenerate Prisma client: npx prisma generate

