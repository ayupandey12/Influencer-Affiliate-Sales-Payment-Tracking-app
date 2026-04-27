const express = require('express');
const { pool } = require('../database/schema');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get all payments
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { influencer_id, status, start_date, end_date } = req.query;
    
    let query = `
      SELECT p.*, i.referral_code, u.name as influencer_name
      FROM payments p
      LEFT JOIN influencers i ON p.influencer_id = i.id
      LEFT JOIN users u ON i.user_id = u.id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 1;
    
    if (influencer_id) {
      query += ` AND p.influencer_id = $${paramCount++}`;
      params.push(influencer_id);
    }
    
    if (status) {
      query += ` AND p.status = $${paramCount++}`;
      params.push(status);
    }
    
    if (start_date && end_date) {
      query += ` AND p.created_at BETWEEN $${paramCount++} AND $${paramCount++}`;
      params.push(start_date, end_date);
    }
    
    query += ` ORDER BY p.created_at DESC`;
    
    const payments = await pool.query(query, params);
    res.json(payments.rows);
  } catch (error) {
    console.error('Get payments error:', error);
    res.status(500).json({ error: 'Failed to get payments' });
  }
});

// Get pending payments for an influencer
router.get('/pending/:influencerId', authMiddleware, async (req, res) => {
  try {
    const { influencerId } = req.params;
    
    const pending = await pool.query(`
      SELECT 
        COALESCE(SUM(commission_amount), 0) as pending_commission
      FROM sales
      WHERE influencer_id = $1 AND status = 'completed'
    `, [influencerId]);
    
    const paid = await pool.query(`
      SELECT COALESCE(SUM(amount), 0) as paid_amount
      FROM payments
      WHERE influencer_id = $1 AND status = 'paid'
    `, [influencerId]);
    
    res.json({
      pending_commission: pending.rows[0].pending_commission,
      paid_amount: paid.rows[0].paid_amount,
      available_to_pay: (parseFloat(pending.rows[0].pending_commission) - parseFloat(paid.rows[0].paid_amount)).toFixed(2)
    });
  } catch (error) {
    console.error('Get pending payments error:', error);
    res.status(500).json({ error: 'Failed to get pending payments' });
  }
});

// Create payment request (influencer)
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { amount, payment_method } = req.body;
    
    // Get influencer ID
    const influencer = await pool.query('SELECT * FROM influencers WHERE user_id = $1', [req.user.id]);
    if (influencer.rows.length === 0) {
      return res.status(404).json({ error: 'Influencer profile not found' });
    }
    
    const influencerId = influencer.rows[0].id;
    
    // Calculate pending commission
    const pending = await pool.query(`
      SELECT COALESCE(SUM(commission_amount), 0) as total
      FROM sales
      WHERE influencer_id = $1 AND status = 'completed'
    `, [influencerId]);
    
    const paid = await pool.query(`
      SELECT COALESCE(SUM(amount), 0) as total
      FROM payments
      WHERE influencer_id = $1 AND status IN ('pending', 'approved', 'paid')
    `, [influencerId]);
    
    const available = parseFloat(pending.rows[0].total) - parseFloat(paid.rows[0].total);
    
    if (parseFloat(amount) > available) {
      return res.status(400).json({ error: 'Amount exceeds available commission', available });
    }
    
    // Create payment
    const newPayment = await pool.query(`
      INSERT INTO payments (influencer_id, amount, payment_method, status)
      VALUES ($1, $2, $3, 'pending')
      RETURNING *
    `, [influencerId, amount, payment_method]);
    
    res.status(201).json({
      message: 'Payment request created',
      payment: newPayment.rows[0]
    });
  } catch (error) {
    console.error('Create payment error:', error);
    res.status(500).json({ error: 'Failed to create payment request' });
  }
});

// Approve payment (admin/finance)
router.put('/:id/approve', authMiddleware, roleMiddleware('admin', 'finance'), async (req, res) => {
  try {
    const { id } = req.params;
    
    const updated = await pool.query(`
      UPDATE payments 
      SET status = 'approved', 
          processed_by = $1,
          processed_at = CURRENT_TIMESTAMP
      WHERE id = $2 AND status = 'pending'
      RETURNING *
    `, [req.user.id, id]);
    
    if (updated.rows.length === 0) {
      return res.status(404).json({ error: 'Payment not found or already processed' });
    }
    
    res.json({
      message: 'Payment approved',
      payment: updated.rows[0]
    });
  } catch (error) {
    console.error('Approve payment error:', error);
    res.status(500).json({ error: 'Failed to approve payment' });
  }
});

// Mark as paid (admin/finance)
router.put('/:id/mark-paid', authMiddleware, roleMiddleware('admin', 'finance'), async (req, res) => {
  try {
    const { id } = req.params;
    const { transaction_id, notes } = req.body;
    
    const updated = await pool.query(`
      UPDATE payments 
      SET status = 'paid', 
          transaction_id = $1,
          notes = $2,
          processed_by = $3,
          processed_at = CURRENT_TIMESTAMP
      WHERE id = $4 AND status = 'approved'
      RETURNING *
    `, [transaction_id, notes, req.user.id, id]);
    
    if (updated.rows.length === 0) {
      return res.status(404).json({ error: 'Payment not found or not approved' });
    }
    
    res.json({
      message: 'Payment marked as paid',
      payment: updated.rows[0]
    });
  } catch (error) {
    console.error('Mark paid error:', error);
    res.status(500).json({ error: 'Failed to mark payment as paid' });
  }
});

// Reject payment (admin/finance)
router.put('/:id/reject', authMiddleware, roleMiddleware('admin', 'finance'), async (req, res) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;
    
    const updated = await pool.query(`
      UPDATE payments 
      SET status = 'rejected', 
          notes = COALESCE($1, notes),
          processed_by = $2,
          processed_at = CURRENT_TIMESTAMP
      WHERE id = $3 AND status = 'pending'
      RETURNING *
    `, [notes, req.user.id, id]);
    
    if (updated.rows.length === 0) {
      return res.status(404).json({ error: 'Payment not found or already processed' });
    }
    
    res.json({
      message: 'Payment rejected',
      payment: updated.rows[0]
    });
  } catch (error) {
    console.error('Reject payment error:', error);
    res.status(500).json({ error: 'Failed to reject payment' });
  }
});

// Get payment summary
router.get('/summary', authMiddleware, async (req, res) => {
  try {
    const summary = await pool.query(`
      SELECT 
        COUNT(*) as total_payments,
        COALESCE(SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END), 0) as pending,
        COALESCE(SUM(CASE WHEN status = 'approved' THEN amount ELSE 0 END), 0) as approved,
        COALESCE(SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END), 0) as paid
      FROM payments
    `);
    
    res.json(summary.rows[0]);
  } catch (error) {
    console.error('Get payment summary error:', error);
    res.status(500).json({ error: 'Failed to get payment summary' });
  }
});

// Export payments (CSV)
router.get('/export', authMiddleware, roleMiddleware('admin', 'finance'), async (req, res) => {
  try {
    const payments = await pool.query(`
      SELECT 
        p.id,
        u.name as influencer_name,
        i.referral_code,
        p.amount,
        p.status,
        p.payment_method,
        p.transaction_id,
        p.created_at,
        p.processed_at
      FROM payments p
      LEFT JOIN influencers i ON p.influencer_id = i.id
      LEFT JOIN users u ON i.user_id = u.id
      ORDER BY p.created_at DESC
    `);
    
    // Create CSV
    const headers = ['ID', 'Influencer', 'Referral Code', 'Amount', 'Status', 'Payment Method', 'Transaction ID', 'Created', 'Processed'];
    const rows = payments.rows.map(p => [
      p.id,
      p.influencer_name,
      p.referral_code,
      p.amount,
      p.status,
      p.payment_method || '',
      p.transaction_id || '',
      p.created_at,
      p.processed_at || ''
    ]);
    
    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=payments.csv');
    res.send(csv);
  } catch (error) {
    console.error('Export payments error:', error);
    res.status(500).json({ error: 'Failed to export payments' });
  }
});

module.exports = router;