const express = require('express');
const { pool } = require('../database/schema');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get all sales (admin/finance)
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { influencer_id, start_date, end_date, status } = req.query;
    
    let query = `
      SELECT s.*, i.referral_code, u.name as influencer_name
      FROM sales s
      LEFT JOIN influencers i ON s.influencer_id = i.id
      LEFT JOIN users u ON i.user_id = u.id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 1;
    
    if (influencer_id) {
      query += ` AND s.influencer_id = $${paramCount++}`;
      params.push(influencer_id);
    }
    
    if (start_date && end_date) {
      query += ` AND s.created_at BETWEEN $${paramCount++} AND $${paramCount++}`;
      params.push(start_date, end_date);
    }
    
    if (status) {
      query += ` AND s.status = $${paramCount++}`;
      params.push(status);
    }
    
    query += ` ORDER BY s.created_at DESC`;
    
    const sales = await pool.query(query, params);
    res.json(sales.rows);
  } catch (error) {
    console.error('Get sales error:', error);
    res.status(500).json({ error: 'Failed to get sales' });
  }
});

// Record a new sale (admin only)
router.post('/', authMiddleware, roleMiddleware('admin', 'finance'), async (req, res) => {
  try {
    const { influencer_id, order_id, customer_email, amount, product_name, referral_source } = req.body;
    
    if (!influencer_id || !order_id || !amount) {
      return res.status(400).json({ error: 'Influencer ID, order ID, and amount are required' });
    }
    
    // Get influencer commission rate
    const influencer = await pool.query('SELECT * FROM influencers WHERE id = $1', [influencer_id]);
    if (influencer.rows.length === 0) {
      return res.status(404).json({ error: 'Influencer not found' });
    }
    
    const commissionRate = parseFloat(influencer.rows[0].commission_rate) || 10;
    const commissionAmount = (parseFloat(amount) * commissionRate / 100).toFixed(2);
    
    // Create sale
    const newSale = await pool.query(`
      INSERT INTO sales (influencer_id, order_id, customer_email, amount, commission_amount, product_name, referral_source)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `, [influencer_id, order_id, customer_email, amount, commissionAmount, product_name, referral_source]);
    
    // Update influencer stats
    await pool.query(`
      UPDATE influencers 
      SET total_sales = total_sales + 1,
          total_revenue = total_revenue + $1
      WHERE id = $2
    `, [amount, influencer_id]);
    
    // Update analytics
    const today = new Date().toISOString().split('T')[0];
    await pool.query(`
      INSERT INTO analytics (influencer_id, date, conversions, revenue)
      VALUES ($1, $2, 1, $3)
      ON CONFLICT (influencer_id, date) 
      DO UPDATE SET 
        conversions = analytics.conversions + 1,
        revenue = analytics.revenue + $3
    `, [influencer_id, today, amount]);
    
    res.status(201).json({
      message: 'Sale recorded successfully',
      sale: newSale.rows[0],
      commission: commissionAmount
    });
  } catch (error) {
    console.error('Create sale error:', error);
    res.status(500).json({ error: 'Failed to record sale' });
  }
});

// Get sale by ID
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const sale = await pool.query(`
      SELECT s.*, i.referral_code, u.name as influencer_name
      FROM sales s
      LEFT JOIN influencers i ON s.influencer_id = i.id
      LEFT JOIN users u ON i.user_id = u.id
      WHERE s.id = $1
    `, [id]);
    
    if (sale.rows.length === 0) {
      return res.status(404).json({ error: 'Sale not found' });
    }
    
    res.json(sale.rows[0]);
  } catch (error) {
    console.error('Get sale error:', error);
    res.status(500).json({ error: 'Failed to get sale' });
  }
});

// Update sale status
router.put('/:id/status', authMiddleware, roleMiddleware('admin', 'finance'), async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    if (!['pending', 'completed', 'refunded', 'cancelled'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    
    const updated = await pool.query(`
      UPDATE sales SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *
    `, [status, id]);
    
    if (updated.rows.length === 0) {
      return res.status(404).json({ error: 'Sale not found' });
    }
    
    res.json(updated.rows[0]);
  } catch (error) {
    console.error('Update sale status error:', error);
    res.status(500).json({ error: 'Failed to update sale status' });
  }
});

// Get sales summary
router.get('/summary/overview', authMiddleware, async (req, res) => {
  try {
    const summary = await pool.query(`
      SELECT 
        COUNT(*) as total_sales,
        COALESCE(SUM(amount), 0) as total_revenue,
        COALESCE(SUM(commission_amount), 0) as total_commission,
        COUNT(DISTINCT influencer_id) as active_influencers
      FROM sales
      WHERE status = 'completed'
    `);
    
    // Sales by day (last 30 days)
    const dailySales = await pool.query(`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as sales_count,
        SUM(amount) as revenue
      FROM sales
      WHERE status = 'completed' 
        AND created_at > NOW() - INTERVAL '30 days'
      GROUP BY DATE(created_at)
      ORDER BY date
    `);
    
    // Top influencers
    const topInfluencers = await pool.query(`
      SELECT 
        i.id,
        u.name,
        i.referral_code,
        COUNT(s.id) as sales_count,
        COALESCE(SUM(s.amount), 0) as revenue
      FROM influencers i
      JOIN users u ON i.user_id = u.id
      LEFT JOIN sales s ON s.influencer_id = i.id AND s.status = 'completed'
      GROUP BY i.id, u.name, i.referral_code
      ORDER BY revenue DESC
      LIMIT 10
    `);
    
    res.json({
      summary: summary.rows[0],
      daily_sales: dailySales.rows,
      top_influencers: topInfluencers.rows
    });
  } catch (error) {
    console.error('Get summary error:', error);
    res.status(500).json({ error: 'Failed to get summary' });
  }
});

module.exports = router;