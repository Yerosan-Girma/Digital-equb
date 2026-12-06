const express = require('express');
const router = express.Router();
const { pool } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');
const { auditLog } = require('../middleware/audit');

// ==================== Group Invitations Endpoints ====================

/**
 * POST /api/groups/:groupId/invitations
 * Invite a user to a group (admin only)
 * Requires: User must be group admin
 */
router.post('/:groupId/invitations',
  authenticate,
  [
    body('invitee_email')
      .isEmail()
      .normalizeEmail()
      .withMessage('Valid email is required')
  ],
  auditLog('invitation_sent', 'group_invitation', (req) => req.params.groupId),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    try {
      const { groupId } = req.params;
      const { invitee_email } = req.body;

      // Check if user is group admin
      const [memberRows] = await pool.execute(
        'SELECT role FROM group_members WHERE group_id = ? AND user_id = ?',
        [groupId, req.user.id]
      );

      if (memberRows.length === 0 || memberRows[0].role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Only group admins can invite members'
        });
      }

      // Check if group exists
      const [groupRows] = await pool.execute(
        'SELECT id, name, max_members, current_members FROM equb_groups WHERE id = ?',
        [groupId]
      );

      if (groupRows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Group not found'
        });
      }

      const group = groupRows[0];

      // Check if group is at capacity
      if (group.current_members >= group.max_members) {
        return res.status(400).json({
          success: false,
          message: 'Group is at maximum capacity'
        });
      }

      // Check if email is already a member
      const [existingMemberRows] = await pool.execute(
        `SELECT gm.id FROM group_members gm
         JOIN users u ON gm.user_id = u.id
         WHERE gm.group_id = ? AND u.email = ?`,
        [groupId, invitee_email]
      );

      if (existingMemberRows.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'User is already a member of this group'
        });
      }

      // Check if invitation already exists (pending or not expired)
      const [existingInviteRows] = await pool.execute(
        `SELECT id, status FROM group_invitations
         WHERE group_id = ? AND invitee_email = ? AND status = 'pending' 
         AND expires_at > NOW()`,
        [groupId, invitee_email]
      );

      if (existingInviteRows.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'An active invitation already exists for this email'
        });
      }

      // Create invitation (7-day expiry)
      const [result] = await pool.execute(
        `INSERT INTO group_invitations (group_id, invitee_email, invited_by, status, created_at, expires_at)
         VALUES (?, ?, ?, 'pending', NOW(), DATE_ADD(NOW(), INTERVAL 7 DAY))`,
        [groupId, invitee_email, req.user.id]
      );

      // Create notification for invitee if they're already a user
      const [userRows] = await pool.execute(
        'SELECT id FROM users WHERE email = ?',
        [invitee_email]
      );

      if (userRows.length > 0) {
        await pool.execute(
          `INSERT INTO notifications (user_id, title, message, type, related_group_id, created_at)
           VALUES (?, ?, ?, ?, ?, NOW())`,
          [
            userRows[0].id,
            `Invited to join ${group.name}`,
            `You've been invited to join the Equb group "${group.name}". Accept or reject the invitation.`,
            'group_invite',
            groupId
          ]
        );
      }

      return res.status(201).json({
        success: true,
        message: 'Invitation sent successfully',
        data: {
          invitationId: result.insertId,
          email: invitee_email,
          groupName: group.name,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        }
      });
    } catch (error) {
      console.error('Failed to send invitation:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to send invitation'
      });
    }
  }
);

/**
 * GET /api/invitations/pending
 * Get pending invitations for logged-in user
 */
router.get('/pending',
  authenticate,
  async (req, res) => {
    try {
      const userEmail = req.user.email;

      // Get user's email (in case they're a registered user)
      const [userRows] = await pool.execute(
        'SELECT id, email FROM users WHERE email = ? AND is_active = 1',
        [userEmail]
      );

      if (userRows.length === 0) {
        return res.json({
          success: true,
          invitations: [],
          message: 'No pending invitations'
        });
      }

      // Get pending invitations for this user
      const [invitations] = await pool.execute(
        `SELECT gi.id, gi.group_id, gi.invitee_email, gi.created_at, gi.expires_at,
                g.name as group_name, g.description, g.contribution_amount, g.frequency,
                u.full_name as invited_by_name
         FROM group_invitations gi
         JOIN equb_groups g ON gi.group_id = g.id
         JOIN users u ON gi.invited_by = u.id
         WHERE gi.invitee_email = ? AND gi.status = 'pending' AND gi.expires_at > NOW()
         ORDER BY gi.created_at DESC`,
        [userEmail]
      );

      return res.json({
        success: true,
        invitations: invitations.map(inv => ({
          id: inv.id,
          groupId: inv.group_id,
          groupName: inv.group_name,
          groupDescription: inv.description,
          contributionAmount: inv.contribution_amount,
          frequency: inv.frequency,
          invitedBy: inv.invited_by_name,
          sentAt: inv.created_at,
          expiresAt: inv.expires_at
        }))
      });
    } catch (error) {
      console.error('Failed to fetch pending invitations:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch invitations'
      });
    }
  }
);

/**
 * POST /api/invitations/:invitationId/accept
 * Accept a group invitation
 */
router.post('/:invitationId/accept',
  authenticate,
  auditLog('invitation_accepted', 'group_invitation', (req) => req.params.invitationId),
  async (req, res) => {
    try {
      const { invitationId } = req.params;
      const userEmail = req.user.email;

      // Get invitation
      const [invitations] = await pool.execute(
        `SELECT gi.id, gi.group_id, gi.invitee_email, gi.status, gi.expires_at
         FROM group_invitations gi
         WHERE gi.id = ?`,
        [invitationId]
      );

      if (invitations.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Invitation not found'
        });
      }

      const invitation = invitations[0];

      // Validate invitation
      if (invitation.status !== 'pending') {
        return res.status(400).json({
          success: false,
          message: `Invitation is already ${invitation.status}`
        });
      }

      if (new Date() > new Date(invitation.expires_at)) {
        return res.status(400).json({
          success: false,
          message: 'Invitation has expired'
        });
      }

      if (invitation.invitee_email !== userEmail) {
        return res.status(403).json({
          success: false,
          message: 'You cannot accept an invitation sent to another email'
        });
      }

      // Check if already a member
      const [memberRows] = await pool.execute(
        'SELECT id FROM group_members WHERE group_id = ? AND user_id = ?',
        [invitation.group_id, req.user.id]
      );

      if (memberRows.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'You are already a member of this group'
        });
      }

      // Check group capacity
      const [groupRows] = await pool.execute(
        'SELECT current_members, max_members, name FROM equb_groups WHERE id = ?',
        [invitation.group_id]
      );

      if (groupRows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Group not found'
        });
      }

      const group = groupRows[0];

      if (group.current_members >= group.max_members) {
        return res.status(400).json({
          success: false,
          message: 'Group is at maximum capacity'
        });
      }

      // Add user to group
      await pool.execute(
        `INSERT INTO group_members (group_id, user_id, role, joined_at)
         VALUES (?, ?, 'member', NOW())`,
        [invitation.group_id, req.user.id]
      );

      // Update group member count
      await pool.execute(
        `UPDATE equb_groups
         SET current_members = current_members + 1
         WHERE id = ?`,
        [invitation.group_id]
      );

      // Mark invitation as accepted
      await pool.execute(
        `UPDATE group_invitations SET status = 'accepted' WHERE id = ?`,
        [invitationId]
      );

      // Notify group admin
      const [adminRows] = await pool.execute(
        `SELECT gi.invited_by FROM group_invitations gi WHERE gi.id = ?`,
        [invitationId]
      );

      if (adminRows.length > 0) {
        await pool.execute(
          `INSERT INTO notifications (user_id, title, message, type, related_group_id, created_at)
           VALUES (?, ?, ?, ?, ?, NOW())`,
          [
            adminRows[0].invited_by,
            `New member joined ${group.name}`,
            `${req.user.full_name} has accepted your invitation and joined the group.`,
            'group_update',
            invitation.group_id
          ]
        );
      }

      return res.json({
        success: true,
        message: 'Invitation accepted successfully',
        data: {
          groupId: invitation.group_id,
          groupName: group.name
        }
      });
    } catch (error) {
      console.error('Failed to accept invitation:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to accept invitation'
      });
    }
  }
);

/**
 * POST /api/invitations/:invitationId/reject
 * Reject a group invitation
 */
router.post('/:invitationId/reject',
  authenticate,
  auditLog('invitation_rejected', 'group_invitation', (req) => req.params.invitationId),
  async (req, res) => {
    try {
      const { invitationId } = req.params;
      const userEmail = req.user.email;

      // Get invitation
      const [invitations] = await pool.execute(
        `SELECT id, invitee_email, status FROM group_invitations WHERE id = ?`,
        [invitationId]
      );

      if (invitations.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Invitation not found'
        });
      }

      const invitation = invitations[0];

      // Validate ownership
      if (invitation.invitee_email !== userEmail) {
        return res.status(403).json({
          success: false,
          message: 'You cannot reject an invitation sent to another email'
        });
      }

      if (invitation.status !== 'pending') {
        return res.status(400).json({
          success: false,
          message: `Invitation is already ${invitation.status}`
        });
      }

      // Mark invitation as rejected
      await pool.execute(
        `UPDATE group_invitations SET status = 'rejected' WHERE id = ?`,
        [invitationId]
      );

      return res.json({
        success: true,
        message: 'Invitation rejected successfully'
      });
    } catch (error) {
      console.error('Failed to reject invitation:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to reject invitation'
      });
    }
  }
);

/**
 * GET /api/groups/:groupId/invitations
 * Get all invitations for a group (admin only)
 */
router.get('/:groupId/invitations',
  authenticate,
  async (req, res) => {
    try {
      const { groupId } = req.params;

      // Check if user is group admin
      const [memberRows] = await pool.execute(
        'SELECT role FROM group_members WHERE group_id = ? AND user_id = ?',
        [groupId, req.user.id]
      );

      if (memberRows.length === 0 || memberRows[0].role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Only group admins can view invitations'
        });
      }

      // Get invitations
      const [invitations] = await pool.execute(
        `SELECT id, invitee_email, status, created_at, expires_at
         FROM group_invitations
         WHERE group_id = ?
         ORDER BY created_at DESC`,
        [groupId]
      );

      return res.json({
        success: true,
        invitations: invitations.map(inv => ({
          id: inv.id,
          email: inv.invitee_email,
          status: inv.status,
          sentAt: inv.created_at,
          expiresAt: inv.expires_at,
          isExpired: new Date() > new Date(inv.expires_at)
        }))
      });
    } catch (error) {
      console.error('Failed to fetch group invitations:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch invitations'
      });
    }
  }
);

/**
 * DELETE /api/invitations/:invitationId
 * Cancel/delete an invitation (group admin only)
 */
router.delete('/:invitationId',
  authenticate,
  auditLog('invitation_deleted', 'group_invitation', (req) => req.params.invitationId),
  async (req, res) => {
    try {
      const { invitationId } = req.params;

      // Get invitation
      const [invitations] = await pool.execute(
        `SELECT group_id FROM group_invitations WHERE id = ?`,
        [invitationId]
      );

      if (invitations.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Invitation not found'
        });
      }

      const { group_id } = invitations[0];

      // Check if user is group admin
      const [memberRows] = await pool.execute(
        'SELECT role FROM group_members WHERE group_id = ? AND user_id = ?',
        [group_id, req.user.id]
      );

      if (memberRows.length === 0 || memberRows[0].role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Only group admins can delete invitations'
        });
      }

      // Delete invitation
      await pool.execute(
        `DELETE FROM group_invitations WHERE id = ?`,
        [invitationId]
      );

      return res.json({
        success: true,
        message: 'Invitation deleted successfully'
      });
    } catch (error) {
      console.error('Failed to delete invitation:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to delete invitation'
      });
    }
  }
);

module.exports = router;
