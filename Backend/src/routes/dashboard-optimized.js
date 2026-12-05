const express = require('express');
const router = express.Router();
const { pool } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { deriveDisplayStatus } = require('../utils/equb');

function normalizeDashboardGroup(group) {
  const memberCount = Number(group.member_count ?? group.current_members ?? 0);
  const currentRound = Number(group.current_round_number || 0);
  const totalRounds = Number(group.cycle_total_rounds || group.max_members || memberCount || 0);

  return {
    ...group,
    member_count: memberCount,
    total_rounds: totalRounds,
    current_round_number: currentRound,
    progress_percentage: totalRounds > 0 ? Math.min(100, Math.round((currentRound / totalRounds) * 100)) : 0,
    display_status: deriveDisplayStatus({ ...group, member_count: memberCount }),
    is_public: Boolean(group.is_public),
  };
}

async function fetchUserStats(userId) {
  const [[groupStatsRows], [paymentStatsRows], [payoutStatsRows], [notifStatsRows]] = await Promise.all([
    pool.query(
      `SELECT
         COUNT(*) AS total_groups,
         SUM(CASE WHEN g.status = 'active' THEN 1 ELSE 0 END) AS active_groups,
         SUM(CASE WHEN g.status = 'open' THEN 1 ELSE 0 END) AS open_groups,
         SUM(CASE WHEN g.status = 'completed' THEN 1 ELSE 0 END) AS completed_groups,
         SUM(CASE WHEN gm.role = 'admin' THEN 1 ELSE 0 END) AS groups_as_admin
       FROM group_members gm
       JOIN equb_groups g ON gm.group_id = g.id
       WHERE gm.user_id = ?`,
      [userId]
    ),
    pool.query(
      `SELECT
         COALESCE(SUM(CASE WHEN status = 'completed' THEN amount ELSE 0 END), 0) AS total_contributed,
         COALESCE(SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END), 0) AS pending_amount,
         COUNT(CASE WHEN status = 'pending' THEN 1 END) AS pending_payments,
         COUNT(CASE WHEN status = 'completed' THEN 1 END) AS completed_payments
       FROM payments
       WHERE payer_id = ?`,
      [userId]
    ),
    pool.query(
      `SELECT
         COALESCE(SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END), 0) AS total_received,
         COALESCE(SUM(CASE WHEN status = 'scheduled' THEN amount ELSE 0 END), 0) AS upcoming_payout,
         COUNT(CASE WHEN status = 'scheduled' THEN 1 END) AS scheduled_payouts
       FROM payouts
       WHERE recipient_id = ?`,
      [userId]
    ),
    pool.query(
      `SELECT COUNT(*) AS unread_notifications
       FROM notifications
       WHERE user_id = ? AND is_read = 0`,
      [userId]
    ),
  ]);

  const g = groupStatsRows[0] || {};
  const p = paymentStatsRows[0] || {};
  const po = payoutStatsRows[0] || {};
  const n = notifStatsRows[0] || {};

  return {
    groups: {
      total_groups: Number(g.total_groups || 0),
      active_groups: Number(g.active_groups || 0),
      open_groups: Number(g.open_groups || 0),
      completed_groups: Number(g.completed_groups || 0),
      groups_as_admin: Number(g.groups_as_admin || 0),
    },
    payments: {
      total_contributed: Number(p.total_contributed || 0),
      pending_amount: Number(p.pending_amount || 0),
      pending_payments: Number(p.pending_payments || 0),
      completed_payments: Number(p.completed_payments || 0),
    },
    payouts: {
      total_received: Number(po.total_received || 0),
      upcoming_payout: Number(po.upcoming_payout || 0),
      scheduled_payouts: Number(po.scheduled_payouts || 0),
    },
    unread_notifications: Number(n.unread_notifications || 0),
  };
}

// GET /api/dashboard-optimized/combined - Parallelized exact queries for dashboard overview
router.get('/combined', authenticate, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const start = Date.now();

    const [
      stats,
      [groupRows],
      [upcomingPaymentRows],
      [recentPaymentRows],
      [payoutRows],
      [notificationRows],
      [trendRows],
    ] = await Promise.all([
      fetchUserStats(userId),
      pool.query(
        `SELECT
           g.id, g.name, g.description, g.contribution_amount, g.frequency,
           g.max_members, g.current_members, g.cycle_total_rounds, g.status,
           g.start_date, g.end_date, g.is_public, g.created_by,
           gm.role, gm.payout_order, gm.has_received_payout, gm.payout_date, gm.joined_at,
           creator.full_name AS creator_name,
           admin_user.full_name AS admin_name,
           COALESCE(mc.member_count, 0) AS member_count,
           latest_round.round_number AS current_round_number,
           latest_round.due_date AS next_payment_date,
           winner.full_name AS current_winner_name,
           my_round_pay.status AS current_payment_status
         FROM group_members gm
         JOIN equb_groups g ON gm.group_id = g.id
         JOIN users creator ON creator.id = g.created_by
         LEFT JOIN (
           SELECT group_id, COUNT(*) AS member_count
           FROM group_members
           GROUP BY group_id
         ) mc ON mc.group_id = g.id
         LEFT JOIN (
           SELECT group_id, MIN(user_id) AS user_id
           FROM group_members
           WHERE role = 'admin'
           GROUP BY group_id
         ) admin_member ON admin_member.group_id = g.id
         LEFT JOIN users admin_user ON admin_user.id = admin_member.user_id
         LEFT JOIN (
           SELECT r.id, r.group_id, r.round_number, r.due_date, r.winner_id
           FROM equb_rounds r
           JOIN (
             SELECT group_id, MAX(round_number) AS max_round
             FROM equb_rounds
             WHERE status IN ('collecting', 'winner_selected')
             GROUP BY group_id
           ) max_r ON max_r.group_id = r.group_id AND max_r.max_round = r.round_number
         ) latest_round ON latest_round.group_id = g.id
         LEFT JOIN users winner ON winner.id = latest_round.winner_id
         LEFT JOIN payments my_round_pay ON my_round_pay.group_id = g.id
           AND my_round_pay.round_id = latest_round.id
           AND my_round_pay.payer_id = gm.user_id
         WHERE gm.user_id = ?
         ORDER BY FIELD(g.status, 'active', 'open', 'completed', 'cancelled'), gm.joined_at DESC
         LIMIT 6`,
        [userId]
      ),
      pool.query(
        `SELECT
           p.id, p.group_id, p.round_id, p.round_number, p.amount, p.status,
           p.payment_method, p.due_date, p.created_at,
           g.name AS group_name, g.frequency
         FROM payments p
         JOIN equb_groups g ON g.id = p.group_id
         WHERE p.payer_id = ? AND p.status = 'pending'
         ORDER BY COALESCE(p.due_date, DATE(p.created_at)) ASC, p.created_at ASC
         LIMIT 6`,
        [userId]
      ),
      pool.query(
        `SELECT
           p.id, p.group_id, p.round_id, p.round_number, p.amount, p.status,
           p.payment_method, p.transaction_ref, p.due_date, p.paid_at, p.created_at,
           g.name AS group_name
         FROM payments p
         JOIN equb_groups g ON g.id = p.group_id
         WHERE p.payer_id = ?
         ORDER BY COALESCE(p.paid_at, p.created_at) DESC
         LIMIT 8`,
        [userId]
      ),
      pool.query(
        `SELECT
           po.id, po.group_id, po.round_id, po.round_number, po.amount, po.status,
           po.scheduled_date, po.paid_at, po.created_at,
           g.name AS group_name
         FROM payouts po
         JOIN equb_groups g ON g.id = po.group_id
         WHERE po.recipient_id = ?
         ORDER BY COALESCE(po.paid_at, po.scheduled_date, po.created_at) DESC
         LIMIT 6`,
        [userId]
      ),
      pool.query(
        `SELECT
           n.id, n.title, n.type, n.message, n.is_read,
           n.related_group_id, n.related_payment_id, n.created_at,
           g.name AS group_name
         FROM notifications n
         LEFT JOIN equb_groups g ON n.related_group_id = g.id
         WHERE n.user_id = ?
         ORDER BY n.created_at DESC
         LIMIT 8`,
        [userId]
      ),
      pool.query(
        `SELECT
           DATE_FORMAT(COALESCE(paid_at, created_at), '%Y-%m') AS month_key,
           DATE_FORMAT(COALESCE(paid_at, created_at), '%b %Y') AS label,
           SUM(amount) AS total_amount,
           COUNT(*) AS payment_count
         FROM payments
         WHERE payer_id = ? AND status = 'completed'
         GROUP BY month_key, label
         ORDER BY month_key ASC
         LIMIT 6`,
        [userId]
      ),
    ]);

    const queryTime = Date.now() - start;

    res.set('X-Query-Time', `${queryTime}ms`);
    res.set('X-Optimization', 'parallel-indexed-queries');

    res.json({
      success: true,
      stats,
      recent_groups: groupRows.map(normalizeDashboardGroup),
      upcoming_payments: upcomingPaymentRows,
      recent_payments: recentPaymentRows,
      recent_payouts: payoutRows,
      recent_notifications: notificationRows,
      contribution_trend: trendRows.map((row) => ({
        month: row.month_key,
        label: row.label,
        amount: Number(row.total_amount || 0),
        count: Number(row.payment_count || 0),
      })),
      performance: {
        query_time: `${queryTime}ms`,
        optimization: 'parallel_indexed_queries',
      },
    });
  } catch (err) {
    console.error('Dashboard combined endpoint error:', err);
    next(err);
  }
});

// GET /api/dashboard-optimized/stats-optimized - Accurate parallel stats endpoint
router.get('/stats-optimized', authenticate, async (req, res, next) => {
  try {
    const start = Date.now();
    const stats = await fetchUserStats(req.user.id);
    const queryTime = Date.now() - start;

    res.set('X-Query-Time', `${queryTime}ms`);
    res.set('X-Optimization', 'parallel-stats-queries');

    res.json({
      success: true,
      stats,
      performance: {
        query_time: `${queryTime}ms`,
        optimization: 'parallel_stats_queries',
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
