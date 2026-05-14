-- ============================================
-- AuditHound v2 Upgrade - Add Runs and Update Schema
-- ============================================
-- Copy this entire file and paste into Supabase SQL Editor
-- https://app.supabase.com/project/_/sql

-- ============================================
-- Update audit_cycles to match v2 requirements
-- ============================================

-- Add label column if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name = 'audit_cycles' AND column_name = 'label') THEN
    ALTER TABLE audit_cycles ADD COLUMN label TEXT;
  END IF;
END $$;

-- Update cycle_type to include 'ad_hoc'
ALTER TABLE audit_cycles DROP CONSTRAINT IF EXISTS audit_cycles_cycle_type_check;
ALTER TABLE audit_cycles ADD CONSTRAINT audit_cycles_cycle_type_check 
  CHECK (cycle_type IN ('monthly', 'quarterly', 'ad_hoc'));

-- Update status to include new values
ALTER TABLE audit_cycles DROP CONSTRAINT IF EXISTS audit_cycles_status_check;
ALTER TABLE audit_cycles ADD CONSTRAINT audit_cycles_status_check 
  CHECK (status IN ('planned', 'in_progress', 'completed'));

-- ============================================
-- Update audit_entities to match v2 requirements
-- ============================================

-- Add role_or_title column if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name = 'audit_entities' AND column_name = 'role_or_title') THEN
    ALTER TABLE audit_entities ADD COLUMN role_or_title TEXT;
  END IF;
END $$;

-- Add primary_urls column if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name = 'audit_entities' AND column_name = 'primary_urls') THEN
    ALTER TABLE audit_entities ADD COLUMN primary_urls JSONB DEFAULT '[]'::jsonb;
    -- Copy existing urls to primary_urls
    UPDATE audit_entities SET primary_urls = urls WHERE urls IS NOT NULL;
  END IF;
END $$;

-- ============================================
-- Create Audit Runs Table
-- ============================================

CREATE TABLE IF NOT EXISTS audit_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  entity_id UUID NOT NULL REFERENCES audit_entities(id) ON DELETE CASCADE,
  cycle_id UUID REFERENCES audit_cycles(id) ON DELETE SET NULL,
  run_type TEXT NOT NULL CHECK (run_type IN ('monthly_monitor', 'quarterly_monitor', 'ad_hoc')),
  status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'queued', 'in_progress', 'completed', 'validated')),
  run_label TEXT NOT NULL,
  run_date TIMESTAMPTZ,
  total_items_reviewed INTEGER,
  total_findings INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_runs_client_id ON audit_runs(client_id);
CREATE INDEX IF NOT EXISTS idx_audit_runs_entity_id ON audit_runs(entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_runs_cycle_id ON audit_runs(cycle_id);
CREATE INDEX IF NOT EXISTS idx_audit_runs_status ON audit_runs(status);
CREATE INDEX IF NOT EXISTS idx_audit_runs_run_type ON audit_runs(run_type);

-- ============================================
-- Update audit_reports to match v2 requirements
-- ============================================

-- Add run_id column if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name = 'audit_reports' AND column_name = 'run_id') THEN
    ALTER TABLE audit_reports ADD COLUMN run_id UUID REFERENCES audit_runs(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_audit_reports_run_id ON audit_reports(run_id);
  END IF;
END $$;

-- Update report_type constraint if needed
ALTER TABLE audit_reports DROP CONSTRAINT IF EXISTS audit_reports_report_type_check;
ALTER TABLE audit_reports ADD CONSTRAINT audit_reports_report_type_check 
  CHECK (report_type IN ('company_marketing', 'mlo_marketing', 'brand_review', 'full_cycle', 'targeted', 'manual'));

-- ============================================
-- Update audit_findings to match v2 requirements
-- ============================================

-- Add run_id column if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name = 'audit_findings' AND column_name = 'run_id') THEN
    ALTER TABLE audit_findings ADD COLUMN run_id UUID REFERENCES audit_runs(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_audit_findings_run_id ON audit_findings(run_id);
  END IF;
END $$;

-- Add platform and content_url columns if they don't exist
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name = 'audit_findings' AND column_name = 'platform') THEN
    ALTER TABLE audit_findings ADD COLUMN platform TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name = 'audit_findings' AND column_name = 'content_url') THEN
    ALTER TABLE audit_findings ADD COLUMN content_url TEXT;
  END IF;
END $$;

-- Add type column if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name = 'audit_findings' AND column_name = 'type') THEN
    ALTER TABLE audit_findings ADD COLUMN type TEXT;
    -- Copy finding_type to type
    UPDATE audit_findings SET type = finding_type WHERE finding_type IS NOT NULL;
  END IF;
END $$;

-- Add remediation_evidence column if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name = 'audit_findings' AND column_name = 'remediation_evidence') THEN
    ALTER TABLE audit_findings ADD COLUMN remediation_evidence JSONB;
    -- Copy remediation_evidence_urls to remediation_evidence if it exists
    UPDATE audit_findings SET remediation_evidence = remediation_evidence_urls::jsonb 
    WHERE remediation_evidence_urls IS NOT NULL;
  END IF;
END $$;

-- ============================================
-- Update audit_actions_log to match v2 requirements
-- ============================================

-- Add entity_id column if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name = 'audit_actions_log' AND column_name = 'entity_id') THEN
    ALTER TABLE audit_actions_log ADD COLUMN entity_id UUID REFERENCES audit_entities(id) ON DELETE CASCADE;
    CREATE INDEX IF NOT EXISTS idx_audit_actions_log_entity_id ON audit_actions_log(entity_id);
  END IF;
END $$;

-- Add run_id column if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name = 'audit_actions_log' AND column_name = 'run_id') THEN
    ALTER TABLE audit_actions_log ADD COLUMN run_id UUID REFERENCES audit_runs(id) ON DELETE CASCADE;
    CREATE INDEX IF NOT EXISTS idx_audit_actions_log_run_id ON audit_actions_log(run_id);
  END IF;
END $$;

-- Add metadata column if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name = 'audit_actions_log' AND column_name = 'metadata') THEN
    ALTER TABLE audit_actions_log ADD COLUMN metadata JSONB;
    -- Copy metadata_json to metadata
    UPDATE audit_actions_log SET metadata = metadata_json WHERE metadata_json IS NOT NULL;
  END IF;
END $$;

-- ============================================
-- Create audit_entity_risk_score table
-- ============================================

DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables 
                 WHERE table_name = 'audit_entity_risk_score') THEN
    -- Create new table
    CREATE TABLE audit_entity_risk_score (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
      entity_id UUID NOT NULL REFERENCES audit_entities(id) ON DELETE CASCADE,
      cycle_id UUID REFERENCES audit_cycles(id) ON DELETE SET NULL,
      score INTEGER NOT NULL CHECK (score >= 0 AND score <= 100),
      trend TEXT CHECK (trend IN ('up', 'down', 'flat')),
      calculated_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(client_id, entity_id, cycle_id)
    );
    
    CREATE INDEX IF NOT EXISTS idx_audit_entity_risk_score_client_id ON audit_entity_risk_score(client_id);
    CREATE INDEX IF NOT EXISTS idx_audit_entity_risk_score_entity_id ON audit_entity_risk_score(entity_id);
    CREATE INDEX IF NOT EXISTS idx_audit_entity_risk_score_cycle_id ON audit_entity_risk_score(cycle_id);
    
    -- Migrate data from audit_compliance_score if it exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'audit_compliance_score') THEN
      INSERT INTO audit_entity_risk_score (client_id, entity_id, cycle_id, score, trend, calculated_at)
      SELECT client_id, entity_id, cycle_id, score, trend_direction, updated_at
      FROM audit_compliance_score
      ON CONFLICT DO NOTHING;
    END IF;
  END IF;
END $$;

-- ============================================
-- Add updated_at trigger for audit_runs
-- ============================================

-- Create the function if it doesn't exist
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger if it doesn't exist
DROP TRIGGER IF EXISTS update_audit_runs_updated_at ON audit_runs;
CREATE TRIGGER update_audit_runs_updated_at 
  BEFORE UPDATE ON audit_runs
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();





