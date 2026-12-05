function addFrequency(dateValue, frequency, steps = 1) {
  const date = new Date(dateValue);

  if (frequency === "daily") {
    date.setDate(date.getDate() + steps);
    return date;
  }

  if (frequency === "weekly") {
    date.setDate(date.getDate() + 7 * steps);
    return date;
  }

  date.setMonth(date.getMonth() + steps);
  return date;
}

function formatDate(dateValue) {
  const date = new Date(dateValue);
  return date.toISOString().split("T")[0];
}

function buildRoundDueDate(group, roundNumber) {
  const startDate = group.start_date || new Date();
  const dueDate = addFrequency(startDate, group.frequency, Math.max(roundNumber - 1, 0));
  return formatDate(dueDate);
}

function buildTransactionReference(prefix = "TB") {
  const random = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${Date.now()}-${random}`;
}

async function createNotification(
  conn,
  { userId, title, message, type = "system", relatedGroupId = null, relatedPaymentId = null }
) {
  await conn.query(
    `INSERT INTO notifications (user_id, title, message, type, related_group_id, related_payment_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, NOW())`,
    [userId, title, message, type, relatedGroupId, relatedPaymentId]
  );
}

async function createNotificationsForUsers(conn, userIds, payload) {
  const uniqueIds = [...new Set((userIds || []).filter(Boolean))];
  if (!uniqueIds.length) {
    return;
  }

  const now = new Date();
  const values = uniqueIds.map((userId) => [
    userId,
    payload.title,
    payload.message,
    payload.type || "system",
    payload.relatedGroupId || null,
    payload.relatedPaymentId || null,
    now,
  ]);

  await conn.query(
    `INSERT INTO notifications (user_id, title, message, type, related_group_id, related_payment_id, created_at)
     VALUES ?`,
    [values]
  );
}

async function createNotificationsBatch(conn, items) {
  if (!items || !items.length) {
    return;
  }

  const now = new Date();
  const values = items.map((item) => [
    item.userId,
    item.title,
    item.message,
    item.type || "system",
    item.relatedGroupId || null,
    item.relatedPaymentId || null,
    now,
  ]);

  await conn.query(
    `INSERT INTO notifications (user_id, title, message, type, related_group_id, related_payment_id, created_at)
     VALUES ?`,
    [values]
  );
}

async function getGroupById(conn, groupId) {
  const [rows] = await conn.query(
    `SELECT g.*,
        (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = g.id) AS member_count
     FROM equb_groups g
     WHERE g.id = ?`,
    [groupId]
  );

  return rows[0] || null;
}

async function ensureCycleTotalRounds(conn, groupId) {
  const group = await getGroupById(conn, groupId);
  if (!group) {
    return null;
  }

  if (group.cycle_total_rounds) {
    return group;
  }

  await conn.query(
    `UPDATE equb_groups
     SET cycle_total_rounds = ?
     WHERE id = ?`,
    [group.member_count, groupId]
  );

  return getGroupById(conn, groupId);
}

async function getGroupMembers(conn, groupId) {
  const [rows] = await conn.query(
    `SELECT gm.*, u.full_name, u.email, u.phone, u.avatar_url
     FROM group_members gm
     JOIN users u ON u.id = gm.user_id
     WHERE gm.group_id = ?
     ORDER BY gm.payout_order ASC, gm.joined_at ASC`,
    [groupId]
  );

  return rows;
}

async function getCurrentRound(conn, groupId) {
  const [rows] = await conn.query(
    `SELECT r.*, u.full_name AS winner_name
     FROM equb_rounds r
     LEFT JOIN users u ON u.id = r.winner_id
     WHERE r.group_id = ? AND r.status IN ('collecting', 'winner_selected')
     ORDER BY r.round_number DESC
     LIMIT 1`,
    [groupId]
  );

  return rows[0] || null;
}

async function getRoundById(conn, roundId) {
  const [rows] = await conn.query(
    `SELECT r.*, u.full_name AS winner_name
     FROM equb_rounds r
     LEFT JOIN users u ON u.id = r.winner_id
     WHERE r.id = ?`,
    [roundId]
  );

  return rows[0] || null;
}

async function createRound(conn, group, roundNumber) {
  const dueDate = buildRoundDueDate(group, roundNumber);

  const [result] = await conn.query(
    `INSERT INTO equb_rounds (group_id, round_number, due_date, status)
     VALUES (?, ?, ?, 'collecting')`,
    [group.id, roundNumber, dueDate]
  );

  const roundId = result.insertId;
  await ensureRoundPaymentsForMembers(conn, group, {
    roundId,
    roundNumber,
    dueDate,
  });

  return getRoundById(conn, roundId);
}

async function ensureCurrentRound(conn, groupId) {
  const group = await getGroupById(conn, groupId);
  if (!group) {
    return null;
  }

  if (group.status !== "active" && group.status !== "open") {
    return null;
  }

  const round = await getCurrentRound(conn, groupId);
  if (!round) {
    const [maxRoundRows] = await conn.query(
      `SELECT COALESCE(MAX(round_number), 0) AS max_round FROM equb_rounds WHERE group_id = ?`,
      [groupId]
    );
    const nextNumber = Number(maxRoundRows[0]?.max_round || 0) + 1;
    return createRound(conn, group, nextNumber);
  }

  return round;
}

async function ensureRoundPaymentsForMembers(
  conn,
  group,
  { roundId, roundNumber, dueDate, onlyUserId = null }
) {
  const params = [
    roundId,
    roundNumber,
    group.contribution_amount,
    dueDate,
    roundId,
    group.id,
  ];
  let userFilter = "";
  if (onlyUserId) {
    userFilter = " AND gm.user_id = ?";
    params.push(onlyUserId);
  }

  await conn.query(
    `INSERT INTO payments (
       group_id,
       payer_id,
       round_id,
       round_number,
       amount,
       status,
       payment_method,
       due_date,
       simulation_status,
       created_at
     )
     SELECT
       gm.group_id,
       gm.user_id,
       ?,
       ?,
       ?,
       'pending',
       'telebirr',
       ?,
       'initiated',
       NOW()
     FROM group_members gm
     LEFT JOIN payments p
       ON p.group_id = gm.group_id
      AND p.payer_id = gm.user_id
      AND p.round_id = ?
     WHERE gm.group_id = ?${userFilter} AND p.id IS NULL`,
    params
  );
}

async function getEligibleWinnerIds(conn, groupId, roundId = null) {
  const [previousWinners] = await conn.query(
    `SELECT DISTINCT winner_id
     FROM equb_rounds
     WHERE group_id = ? AND winner_id IS NOT NULL`,
    [groupId]
  );
  const previousWinnerIds = new Set(previousWinners.map((r) => String(r.winner_id)));

  let paidRows;
  if (roundId) {
    // Authoritative check: member completed payment for this exact round
    [paidRows] = await conn.query(
      `SELECT DISTINCT gm.user_id
       FROM group_members gm
       JOIN payments p
         ON p.group_id = gm.group_id
        AND p.payer_id = gm.user_id
        AND p.round_id = ?
        AND p.status = 'completed'
       WHERE gm.group_id = ?`,
      [roundId, groupId]
    );
  } else {
    [paidRows] = await conn.query(
      `SELECT user_id
       FROM group_members
       WHERE group_id = ? AND has_received_payout = 0`,
      [groupId]
    );
  }

  return paidRows
    .filter((r) => !previousWinnerIds.has(String(r.user_id)))
    .map((r) => r.user_id);
}

async function selectWinnerForRound(
  conn,
  { groupId, selectedByUserId, recipientId = null, selectionMethod = "random" }
) {
  const group = await ensureCycleTotalRounds(conn, groupId);
  if (!group) {
    const error = new Error("Group not found");
    error.status = 404;
    throw error;
  }

  const round = await ensureCurrentRound(conn, groupId);
  if (!round) {
    const error = new Error("There is no active round for this group");
    error.status = 400;
    throw error;
  }

  if (round.winner_id) {
    const error = new Error("Winner already selected for the current round");
    error.status = 400;
    throw error;
  }

  // Authoritative check against payments for this exact round
  const [memberPaymentStatus] = await conn.query(
    `SELECT
       COUNT(DISTINCT gm.user_id) AS total_members,
       COUNT(DISTINCT CASE WHEN p.status = 'completed' THEN gm.user_id END) AS paid_members
     FROM group_members gm
     LEFT JOIN payments p
       ON p.payer_id = gm.user_id
      AND p.group_id = gm.group_id
      AND p.round_id = ?
     WHERE gm.group_id = ?`,
    [round.id, groupId]
  );

  const totalMembers = Number(memberPaymentStatus[0]?.total_members || 0);
  const paidMembers = Number(memberPaymentStatus[0]?.paid_members || 0);

  if (totalMembers === 0 || paidMembers < totalMembers) {
    const error = new Error("All members must complete payment before selecting a winner");
    error.status = 400;
    throw error;
  }

  const eligibleWinnerIds = await getEligibleWinnerIds(conn, groupId, round.id);

  if (!eligibleWinnerIds.length) {
    const error = new Error("All group members have already received a payout");
    error.status = 400;
    throw error;
  }

  let winnerId = recipientId;
  let method = selectionMethod;

  if (winnerId) {
    if (!eligibleWinnerIds.includes(Number(winnerId))) {
      const error = new Error("Selected user is not eligible for this round");
      error.status = 400;
      throw error;
    }
    method = "manual";
  } else {
    const randomIndex = Math.floor(Math.random() * eligibleWinnerIds.length);
    winnerId = eligibleWinnerIds[randomIndex];
    method = selectionMethod === "auto" ? "auto" : "random";
  }

  const amount = Number(group.contribution_amount) * Number(group.member_count || group.current_members || 0);

  await conn.query(
    `INSERT INTO payouts (
      group_id,
      round_id,
      recipient_id,
      round_number,
      amount,
      status,
      scheduled_date,
      created_at
    )
    VALUES (?, ?, ?, ?, ?, 'scheduled', ?, NOW())`,
    [groupId, round.id, winnerId, round.round_number, amount, round.due_date]
  );

  await conn.query(
    `UPDATE equb_rounds
     SET winner_id = ?, winner_selected_by = ?, selection_method = ?, status = 'winner_selected'
     WHERE id = ?`,
    [winnerId, selectedByUserId, method, round.id]
  );

  await conn.query(
    `UPDATE group_members
     SET has_received_payout = 1, payout_date = CURDATE()
     WHERE group_id = ? AND user_id = ?`,
    [groupId, winnerId]
  );

  const members = await getGroupMembers(conn, groupId);
  const winner = members.find((member) => member.user_id === Number(winnerId));

  await createNotificationsForUsers(
    conn,
    members.map((member) => member.user_id),
    {
      title: `Round ${round.round_number} winner selected`,
      message: `${winner?.full_name || "A group member"} won round ${round.round_number} in ${group.name}.`,
      type: "payout",
      relatedGroupId: groupId,
    }
  );

  return getCurrentRound(conn, groupId);
}

async function sendRoundReminders(conn, groupId, adminUserId) {
  const round = await ensureCurrentRound(conn, groupId);
  if (!round) {
    const error = new Error("There is no active round for this group");
    error.status = 400;
    throw error;
  }

  const [pendingPayments] = await conn.query(
    `SELECT p.id, p.payer_id, u.full_name, g.name AS group_name
     FROM payments p
     JOIN users u ON u.id = p.payer_id
     JOIN equb_groups g ON g.id = p.group_id
     WHERE p.group_id = ? AND p.round_id = ? AND p.status = 'pending'`,
    [groupId, round.id]
  );

  const notifications = pendingPayments.map((payment) => ({
    userId: payment.payer_id,
    title: "Payment reminder",
    message: `Your round ${round.round_number} contribution for ${payment.group_name} is still pending.`,
    type: "payment_due",
    relatedGroupId: groupId,
    relatedPaymentId: payment.id,
  }));

  notifications.push({
    userId: adminUserId,
    title: "Reminders sent",
    message: `${pendingPayments.length} reminder notification(s) were sent for round ${round.round_number}.`,
    type: "group_update",
    relatedGroupId: groupId,
  });

  await createNotificationsBatch(conn, notifications);

  return pendingPayments.length;
}

async function closeCurrentRound(conn, { groupId, adminUserId }) {
  const group = await ensureCycleTotalRounds(conn, groupId);
  if (!group) {
    const error = new Error("Group not found");
    error.status = 404;
    throw error;
  }

  const round = await getCurrentRound(conn, groupId);
  if (!round) {
    const error = new Error("No open round found for this group");
    error.status = 400;
    throw error;
  }

  if (!round.winner_id) {
    const error = new Error("Select a winner before closing the round");
    error.status = 400;
    throw error;
  }

  await conn.query(
    `UPDATE payouts
     SET status = 'paid', paid_at = NOW()
     WHERE group_id = ? AND round_id = ? AND recipient_id = ?`,
    [groupId, round.id, round.winner_id]
  );

  await conn.query(
    "UPDATE equb_rounds SET status = 'closed', closed_at = NOW() WHERE id = ?",
    [round.id]
  );

  // Reset per-round payment flag so Round N+1 starts clean
  try {
    await conn.query(
      "UPDATE group_members SET has_paid_current_round = 0 WHERE group_id = ?",
      [groupId]
    );
  } catch (err) {
    if (!err.message.includes("Unknown column")) {
      throw err;
    }
  }

  await createNotification(conn, {
    userId: adminUserId,
    title: "Round closed",
    message: `Round ${round.round_number} for ${group.name} has been closed successfully.`,
    type: "group_update",
    relatedGroupId: groupId,
  });

  const [remainingRows] = await conn.query(
    `SELECT COUNT(*) AS remaining_count
     FROM group_members
     WHERE group_id = ? AND has_received_payout = 0`,
    [groupId]
  );
  const remainingMembers = Number(remainingRows[0]?.remaining_count || 0);

  if (
    remainingMembers === 0 ||
    Number(round.round_number) >= Number(group.cycle_total_rounds || group.member_count || 0)
  ) {
    await conn.query("UPDATE equb_groups SET status = 'completed' WHERE id = ?", [groupId]);
    return { closedRound: round, nextRound: null, groupStatus: "completed" };
  }

  await conn.query(
    `UPDATE equb_groups
     SET status = 'active'
     WHERE id = ?`,
    [groupId]
  );

  const nextRound = await createRound(conn, group, round.round_number + 1);

  return {
    closedRound: round,
    nextRound,
    groupStatus: "active",
  };
}

function deriveDisplayStatus(group) {
  const memberCount = Number(group.member_count ?? group.current_members ?? 0);
  const maxMembers = Number(group.max_members || 0);
  const isFull = memberCount >= maxMembers && maxMembers > 0;

  if (group.status === 'completed') return 'completed';
  if (isFull && (group.status === 'open' || group.status === 'active')) return 'full';
  if (group.status === 'active') return 'active';
  if (group.status === 'open') return 'open';
  return group.status;
}

module.exports = {
  buildRoundDueDate,
  buildTransactionReference,
  createNotification,
  createNotificationsForUsers,
  createNotificationsBatch,
  createRound,
  ensureCycleTotalRounds,
  ensureRoundPaymentsForMembers,
  ensureCurrentRound,
  getCurrentRound,
  getGroupById,
  getGroupMembers,
  selectWinnerForRound,
  sendRoundReminders,
  closeCurrentRound,
  deriveDisplayStatus,
};
