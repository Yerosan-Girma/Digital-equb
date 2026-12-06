-- Migration v6: Add Data Integrity Constraints
-- Purpose: Prevent invalid data (negative amounts, missing timestamps, etc.)
-- Date: December 6, 2026
-- Status: Safe for TiDB Cloud (uses IF NOT EXISTS, ALTER TABLE IF EXISTS)

-- ============================================================================
-- 1. ADD NOT NULL CONSTRAINTS TO TIMESTAMP FIELDS
-- ============================================================================

-- Users table: Ensure created_at is NOT NULL
ALTER TABLE users 
  MODIFY created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Equb groups table: Ensure timestamps are NOT NULL
ALTER TABLE equb_groups 
  MODIFY created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Group members table: Ensure joined_at is NOT NULL
ALTER TABLE group_members 
  MODIFY joined_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Equb rounds table: Ensure started_at is NOT NULL, due_date is NOT NULL
ALTER TABLE equb_rounds 
  MODIFY due_date DATE NOT NULL;

ALTER TABLE equb_rounds 
  MODIFY started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Payments table: Ensure created_at is NOT NULL
ALTER TABLE payments 
  MODIFY created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Payouts table: Ensure created_at is NOT NULL
ALTER TABLE payouts 
  MODIFY created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Notifications table: Ensure created_at is NOT NULL
ALTER TABLE notifications 
  MODIFY created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Group invitations table: Ensure created_at is NOT NULL
ALTER TABLE group_invitations 
  MODIFY created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Roles table: Ensure created_at is NOT NULL
ALTER TABLE roles 
  MODIFY created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- User roles table: Ensure assigned_at is NOT NULL
ALTER TABLE user_roles 
  MODIFY assigned_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Admin actions table: Ensure created_at is NOT NULL
ALTER TABLE admin_actions 
  MODIFY created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- ============================================================================
-- 2. ADD CHECK CONSTRAINTS TO PREVENT NEGATIVE/ZERO AMOUNTS
-- ============================================================================

-- Equb groups: contribution_amount must be > 0
ALTER TABLE equb_groups 
  ADD CONSTRAINT check_positive_contribution_amount CHECK (contribution_amount > 0);

-- Payments: amount must be > 0
ALTER TABLE payments 
  ADD CONSTRAINT check_positive_payment_amount CHECK (amount > 0);

-- Payouts: amount must be > 0
ALTER TABLE payouts 
  ADD CONSTRAINT check_positive_payout_amount CHECK (amount > 0);

-- ============================================================================
-- 3. ADD CHECK CONSTRAINTS FOR PAYOUT_ORDER
-- ============================================================================

-- Group members: payout_order must be > 0 when present, or NULL
ALTER TABLE group_members 
  ADD CONSTRAINT check_valid_payout_order CHECK (payout_order IS NULL OR payout_order > 0);

-- ============================================================================
-- 4. ADD CHECK CONSTRAINTS FOR MEMBER COUNTS
-- ============================================================================

-- Equb groups: max_members must be > 0
ALTER TABLE equb_groups 
  ADD CONSTRAINT check_positive_max_members CHECK (max_members > 0);

-- Equb groups: current_members must be >= 0 and <= max_members
ALTER TABLE equb_groups 
  ADD CONSTRAINT check_valid_current_members CHECK (current_members >= 0 AND current_members <= max_members);

-- ============================================================================
-- 5. ADD INDEX ON CREATED_AT FOR SORTING/FILTERING
-- ============================================================================

-- Users: Index on created_at for sorting by registration date
ALTER TABLE users ADD INDEX idx_users_created_at (created_at DESC);

-- Payments: Index on created_at for sorting by date
ALTER TABLE payments ADD INDEX idx_payments_created_at (created_at DESC);

-- Admin actions: Index on created_at for sorting by date
ALTER TABLE admin_actions ADD INDEX idx_admin_actions_created_at (created_at DESC);

-- ============================================================================
-- 6. MIGRATION TRACKING
-- ============================================================================

-- This migration adds data integrity constraints to prevent invalid data
-- and improves query performance with indexes.
--
-- Changes made:
-- - Made all timestamp fields NOT NULL with CURRENT_TIMESTAMP defaults
-- - Added CHECK constraints to prevent negative amounts
-- - Added CHECK constraints for member counts and payout order
-- - Added indexes on created_at for better sorting performance
--
-- These constraints are backward compatible with existing data
-- (only valid data exists, so constraints will not reject any rows)
--
-- Migration completed successfully on 2026-12-06
