const express = require('express');
const { pool } = require('../database/schema');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();

// Helper function for simple linear regression prediction
const predictSales = (historicalData, daysToPredict) => {
  if (historicalData.length < 2) {
    return { predicted: 0, confidence: 'low', trend: 'insufficient_data' };
  }
  
  const n = historicalData.length;
  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
  
  historicalData.forEach((point, index) => {
    sumX += index;
    sumY += parseFloat(point.revenue || 0);
    sumXY += index * parseFloat(point.revenue || 0);
    sumX2 += index * index;
  });
  
  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;
  
  // Predict next days
  const predictions = [];
  for (let i = 1; i <= daysToPredict; i++) {
    predictions.push(Math.max(0, (slope * (n + i) + intercept)));
  }
  
  const avgRevenue = sumY / n;
  const trend = slope > 0 ? 'upward' : slope < 0 ? 'downward' : 'stable';
  
  return {
    predictions,
    average_daily: avgRevenue.toFixed(2),
    trend,
    growth_rate: slope.toFixed(2)
  };
};

// Helper function to detect anomalies
const detectAnomalies = (data, threshold = 2) => {
  if (data.length < 5) return [];
  
  const values = data.map(d => parseFloat(d.clicks || d.conversions || 0));
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const stdDev = Math.sqrt(values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length);
  
  const anomalies = [];
  data.forEach((point, index) => {
    const value = parseFloat(point.clicks || point.conversions || 0);
    const zScore = stdDev > 0 ? Math.abs((value - mean) / stdDev) : 0;
    
    if (zScore > threshold) {
      anomalies.push({
        date: point.date,
        value,
        expected: mean.toFixed(2),
        anomaly_score: zScore.toFixed(2),
        type: value > mean ? 'spike' : 'drop'
      });
    }
  });
  
  return anomalies;
};

// AI Feature 1: Sales Prediction
router.get('/prediction', authMiddleware, async (req, res) => {
  try {
    const { days = 7, influencer_id } = req.query;
    
    // Get historical sales data
    let query = `
      SELECT 
        DATE(created_at) as date,
        SUM(amount) as revenue,
        COUNT(*) as conversions
      FROM sales
      WHERE status = 'completed'
    `;
    const params = [];
    
    if (influencer_id) {
      query += ` AND influencer_id = $1`;
      params.push(influencer_id);
    }
    
    query += ` GROUP BY DATE(created_at) ORDER BY date DESC LIMIT 30`;
    
    const historicalData = await pool.query(query, params);
    
    if (historicalData.rows.length < 2) {
      return res.json({
        message: 'Insufficient data for prediction',
        predictions: [],
        confidence: 'low',
        note: 'Need at least 2 days of sales data'
      });
    }
    
    const prediction = predictSales(historicalData.rows, parseInt(days));
    
    res.json({
      predictions: prediction.predictions.map((p, i) => ({
        day: i + 1,
        predicted_revenue: p.toFixed(2)
      })),
      average_daily: prediction.average_daily,
      trend: prediction.trend,
      growth_rate: prediction.growth_rate,
      confidence: historicalData.rows.length > 10 ? 'high' : 'medium',
      data_points: historicalData.rows.length
    });
  } catch (error) {
    console.error('Prediction error:', error);
    res.status(500).json({ error: 'Failed to generate prediction' });
  }
});

// AI Feature 2: Influencer Performance Insights
router.get('/insights/:influencerId', authMiddleware, async (req, res) => {
  try {
    const { influencerId } = req.params;
    
    // Get influencer data
    const influencer = await pool.query(`
      SELECT i.*, u.name 
      FROM influencers i 
      JOIN users u ON i.user_id = u.id 
      WHERE i.id = $1
    `, [influencerId]);
    
    if (influencer.rows.length === 0) {
      return res.status(404).json({ error: 'Influencer not found' });
    }
    
    // Get sales by day of week
    const dayOfWeekSales = await pool.query(`
      SELECT 
        TO_CHAR(created_at, 'Day') as day,
        COUNT(*) as sales_count,
        AVG(amount) as avg_order_value
      FROM sales
      WHERE influencer_id = $1 AND status = 'completed'
      GROUP BY TO_CHAR(created_at, 'Day')
      ORDER BY sales_count DESC
    `, [influencerId]);
    
    // Get hourly distribution
    const hourlySales = await pool.query(`
      SELECT 
        EXTRACT(HOUR FROM created_at) as hour,
        COUNT(*) as sales_count
      FROM sales
      WHERE influencer_id = $1 AND status = 'completed'
      GROUP BY EXTRACT(HOUR FROM created_at)
      ORDER BY hour
    `, [influencerId]);
    
    // Calculate conversion rate
    const conversionRate = influencer.rows[0].total_clicks > 0 
      ? ((influencer.rows[0].total_sales / influencer.rows[0].total_clicks) * 100).toFixed(2)
      : 0;
    
    // Generate insights
    const insights = [];
    
    // Best performing day
    if (dayOfWeekSales.rows.length > 0) {
      insights.push({
        type: 'best_day',
        message: `${dayOfWeekSales.rows[0].day.trim()} shows the highest sales activity`,
        data: dayOfWeekSales.rows[0]
      });
    }
    
    // Conversion analysis
    if (parseFloat(conversionRate) > 5) {
      insights.push({
        type: 'high_conversion',
        message: 'Excellent conversion rate - audience engagement is strong',
        data: { conversion_rate: conversionRate }
      });
    } else if (parseFloat(conversionRate) < 1) {
      insights.push({
        type: 'low_conversion',
        message: 'Low conversion rate despite clicks - consider reviewing content strategy',
        data: { conversion_rate: conversionRate }
      });
    }
    
    // Revenue potential
    if (influencer.rows[0].total_clicks > 100 && parseFloat(conversionRate) < 2) {
      insights.push({
        type: 'opportunity',
        message: 'High traffic but low conversion - optimizing landing pages could increase revenue',
        data: { clicks: influencer.rows[0].total_clicks, conversion_rate: conversionRate }
      });
    }
    
    // Peak hours
    if (hourlySales.rows.length > 0) {
      const peakHour = hourlySales.rows.reduce((max, curr) => 
        parseInt(curr.sales_count) > parseInt(max.sales_count) ? curr : max
      );
      insights.push({
        type: 'peak_time',
        message: `Peak sales occur at ${Math.floor(peakHour.hour)}:00 - ${Math.floor(peakHour.hour) + 1}:00`,
        data: { peak_hour: peakHour.hour }
      });
    }
    
    res.json({
      influencer: influencer.rows[0],
      insights,
      conversion_rate: conversionRate,
      day_performance: dayOfWeekSales.rows,
      hourly_distribution: hourlySales.rows
    });
  } catch (error) {
    console.error('Insights error:', error);
    res.status(500).json({ error: 'Failed to generate insights' });
  }
});

// AI Feature 3: Fraud Detection
router.get('/fraud-detection', authMiddleware, roleMiddleware('admin', 'finance'), async (req, res) => {
  try {
    const { days = 7 } = req.query;
    
    // Get click data for analysis
    const clicks = await pool.query(`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as clicks,
        COUNT(DISTINCT ip_address) as unique_ips
      FROM clicks
      WHERE created_at > NOW() - INTERVAL '${days} days'
      GROUP BY DATE(created_at)
      ORDER BY date
    `);
    
    // Get sales data
    const sales = await pool.query(`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as conversions,
        SUM(amount) as revenue
      FROM sales
      WHERE status = 'completed' AND created_at > NOW() - INTERVAL '${days} days'
      GROUP BY DATE(created_at)
      ORDER BY date
    `);
    
    // Detect anomalies in clicks
    const clickAnomalies = detectAnomalies(clicks.rows);
    
    // Check for suspicious patterns
    const suspiciousPatterns = [];
    
    clicks.rows.forEach(day => {
      const daySales = sales.rows.find(s => s.date === day.date);
      const conversionRate = daySales ? (daySales.conversions / day.clicks * 100) : 0;
      
      // Suspicious: very high clicks but no or very few conversions
      if (day.clicks > 50 && (!daySales || daySales.conversions == 0)) {
        suspiciousPatterns.push({
          date: day.date,
          type: 'no_conversion',
          message: `${day.clicks} clicks but zero sales - possible click fraud`,
          clicks: day.clicks
        });
      }
      
      // Suspicious: extremely high conversion rate
      if (conversionRate > 50) {
        suspiciousPatterns.push({
          date: day.date,
          type: 'unusual_conversion',
          message: `Abnormally high conversion rate (${conversionRate.toFixed(1)}%)`,
          clicks: day.clicks,
          conversions: daySales?.conversions
        });
      }
    });
    
    // Check for same IP repeated clicks
    const repeatedIPs = await pool.query(`
      SELECT ip_address, COUNT(*) as click_count
      FROM clicks
      WHERE created_at > NOW() - INTERVAL '${days} days'
      GROUP BY ip_address
      HAVING COUNT(*) > 20
      ORDER BY click_count DESC
      LIMIT 10
    `);
    
    if (repeatedIPs.rows.length > 0) {
      suspiciousPatterns.push({
        type: 'repeated_ips',
        message: 'Detected IPs with unusually high click counts',
        data: repeatedIPs.rows
      });
    }
    
    // Calculate risk score
    let riskScore = 0;
    if (clickAnomalies.length > 0) riskScore += 30;
    if (suspiciousPatterns.length > 0) riskScore += 40;
    if (repeatedIPs.rows.length > 0) riskScore += 30;
    
    res.json({
      risk_score: Math.min(100, riskScore),
      risk_level: riskScore > 70 ? 'high' : riskScore > 40 ? 'medium' : 'low',
      click_anomalies: clickAnomalies,
      suspicious_patterns: suspiciousPatterns,
      repeated_ips: repeatedIPs.rows,
      summary: {
        total_clicks: clicks.rows.reduce((sum, d) => sum + parseInt(d.clicks), 0),
        total_sales: sales.rows.reduce((sum, d) => sum + parseInt(d.conversions), 0),
        days_analyzed: days
      }
    });
  } catch (error) {
    console.error('Fraud detection error:', error);
    res.status(500).json({ error: 'Failed to run fraud detection' });
  }
});

// Get dashboard analytics
router.get('/dashboard', authMiddleware, async (req, res) => {
  try {
    // Total stats
    const totalStats = await pool.query(`
      SELECT 
        (SELECT COUNT(*) FROM users WHERE role = 'influencer') as total_influencers,
        (SELECT COALESCE(SUM(total_clicks), 0) FROM influencers) as total_clicks,
        (SELECT COALESCE(SUM(total_sales), 0) FROM influencers) as total_sales,
        (SELECT COALESCE(SUM(total_revenue), 0) FROM influencers) as total_revenue
    `);
    
    // Sales over time (last 30 days)
    const salesOverTime = await pool.query(`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as sales_count,
        SUM(amount) as revenue
      FROM sales
      WHERE status = 'completed' AND created_at > NOW() - INTERVAL '30 days'
      GROUP BY DATE(created_at)
      ORDER BY date
    `);
    
    // Revenue by influencer (pie chart data)
    const revenueByInfluencer = await pool.query(`
      SELECT 
        u.name,
        COALESCE(SUM(s.amount), 0) as revenue
      FROM influencers i
      JOIN users u ON i.user_id = u.id
      LEFT JOIN sales s ON s.influencer_id = i.id AND s.status = 'completed'
      GROUP BY u.name
      HAVING COALESCE(SUM(s.amount), 0) > 0
      ORDER BY revenue DESC
      LIMIT 5
    `);
    
    // Payment status breakdown
    const paymentStatus = await pool.query(`
      SELECT 
        status,
        COUNT(*) as count,
        SUM(amount) as total
      FROM payments
      GROUP BY status
    `);
    
    // Conversion rate
    const conversionRate = await pool.query(`
      SELECT 
        COALESCE(SUM(total_clicks), 0) as clicks,
        COALESCE(SUM(total_sales), 0) as sales
      FROM influencers
    `);
    
    const cr = conversionRate.rows[0];
    const convRate = cr.clicks > 0 ? ((cr.sales / cr.clicks) * 100).toFixed(2) : 0;
    
    res.json({
      total_stats: totalStats.rows[0],
      sales_over_time: salesOverTime.rows,
      revenue_by_influencer: revenueByInfluencer.rows,
      payment_status: paymentStatus.rows,
      conversion_rate: convRate
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ error: 'Failed to get dashboard data' });
  }
});

module.exports = router;