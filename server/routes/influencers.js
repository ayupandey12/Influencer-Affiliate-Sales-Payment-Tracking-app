const express = require('express');
const { pool } = require('../database/schema');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get all influencers (admin only)
router.get('/', authMiddleware, async (req, res) => {
  try {
    const influencers = await pool.query(`
      SELECT i.*, u.email, u.name, u.created_at as user_created
      FROM influencers i
      JOIN users u ON i.user_id = u.id
      ORDER BY i.created_at DESC
    `);
    res.json(influencers.rows);
  } catch (error) {
    console.error('Get influencers error:', error);
    res.status(500).json({ error: 'Failed to get influencers' });
  }
});

// Get single influencer
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const influencer = await pool.query(`
      SELECT i.*, u.email, u.name, u.created_at as user_created
      FROM influencers i
      JOIN users u ON i.user_id = u.id
      WHERE i.id = $1
    `, [id]);
    
    if (influencer.rows.length === 0) {
      return res.status(404).json({ error: 'Influencer not found' });
    }
    
    res.json(influencer.rows[0]);
  } catch (error) {
    console.error('Get influencer error:', error);
    res.status(500).json({ error: 'Failed to get influencer' });
  }
});

// Update influencer profile
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { commission_rate, bio, social_links } = req.body;
    
    // Check if user owns this influencer record or is admin
    const existing = await pool.query('SELECT * FROM influencers WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Influencer not found' });
    }
    
    if (existing.rows[0].user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const updated = await pool.query(`
      UPDATE influencers 
      SET commission_rate = COALESCE($1, commission_rate),
          bio = COALESCE($2, bio),
          social_links = COALESCE($3, social_links),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $4
      RETURNING *
    `, [commission_rate, bio, social_links ? JSON.stringify(social_links) : null, id]);
    
    res.json(updated.rows[0]);
  } catch (error) {
    console.error('Update influencer error:', error);
    res.status(500).json({ error: 'Failed to update influencer' });
  }
});

// Get influencer analytics
router.get('/:id/analytics', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { start_date, end_date } = req.query;
    
    let dateFilter = '';
    const params = [id];
    
    if (start_date && end_date) {
      dateFilter = 'AND created_at BETWEEN $2 AND $3';
      params.push(start_date, end_date);
    }
    
    const sales = await pool.query(`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as sales_count,
        SUM(amount) as total_revenue,
        SUM(commission_amount) as total_commission
      FROM sales
      WHERE influencer_id = $1 ${dateFilter}
      GROUP BY DATE(created_at)
      ORDER BY date DESC
    `, params);
    
    // Get summary stats
    const summary = await pool.query(`
      SELECT 
        COUNT(*) as total_sales,
        COALESCE(SUM(amount), 0) as total_revenue,
        COALESCE(SUM(commission_amount), 0) as total_commission,
        COUNT(DISTINCT DATE(created_at)) as active_days
      FROM sales
      WHERE influencer_id = $1
    `, [id]);
    
    res.json({
      daily_sales: sales.rows,
      summary: summary.rows[0]
    });
  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({ error: 'Failed to get analytics' });
  }
});

// Track click (public endpoint)
router.post('/track/click', async (req, res) => {
  try {
    const { referral_code, source_url } = req.body;
    const ip_address = req.ip || req.connection.remoteAddress;
    const user_agent = req.headers['user-agent'];
    
    // Find influencer by referral code
    const influencer = await pool.query('SELECT * FROM influencers WHERE referral_code = $1', [referral_code]);
    if (influencer.rows.length === 0) {
      return res.status(404).json({ error: 'Invalid referral code' });
    }
    
    // Record click
    await pool.query(`
      INSERT INTO clicks (influencer_id, referral_code, ip_address, user_agent, source_url)
      VALUES ($1, $2, $3, $4, $5)
    `, [influencer.rows[0].id, referral_code, ip_address, user_agent, source_url]);
    
    // Update influencer click count
    await pool.query(`
      UPDATE influencers SET total_clicks = total_clicks + 1 WHERE id = $1
    `, [influencer.rows[0].id]);
    
    res.json({ 
      message: 'Click tracked',
      influencer_id: influencer.rows[0].id,
      referral_code: referral_code
    });
  } catch (error) {
    console.error('Track click error:', error);
    res.status(500).json({ error: 'Failed to track click' });
  }
});

// Generate new referral code
router.post('/regenerate-code', authMiddleware, async (req, res) => {
  try {
    const newCode = 'INF' + Math.random().toString(36).substring(2, 8).toUpperCase();
    
    // Get influencer by user_id
    const influencer = await pool.query('SELECT * FROM influencers WHERE user_id = $1', [req.user.id]);
    if (influencer.rows.length === 0) {
      return res.status(404).json({ error: 'Influencer profile not found' });
    }
    
    await pool.query('UPDATE influencers SET referral_code = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', 
      [newCode, influencer.rows[0].id]);
    
    res.json({ referral_code: newCode });
  } catch (error) {
    console.error('Regenerate code error:', error);
    res.status(500).json({ error: 'Failed to regenerate code' });
  }
});

module.exports = router;