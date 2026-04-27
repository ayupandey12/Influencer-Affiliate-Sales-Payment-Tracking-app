const { Pool } = require('pg');
const dbConfig = require('../config/db');

const pool = new Pool(dbConfig);

const initDatabase = async () => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    // Create Users table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL CHECK (role IN ('admin', 'influencer', 'finance')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create Influencers table
    await client.query(`
      CREATE TABLE IF NOT EXISTS influencers (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        referral_code VARCHAR(50) UNIQUE NOT NULL,
        commission_rate DECIMAL(5,2) DEFAULT 10.00,
        bio TEXT,
        social_links JSONB,
        total_clicks INTEGER DEFAULT 0,
        total_sales INTEGER DEFAULT 0,
        total_revenue DECIMAL(12,2) DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create Sales table
    await client.query(`
      CREATE TABLE IF NOT EXISTS sales (
        id SERIAL PRIMARY KEY,
        influencer_id INTEGER REFERENCES influencers(id) ON DELETE CASCADE,
        order_id VARCHAR(100) UNIQUE NOT NULL,
        customer_email VARCHAR(255),
        amount DECIMAL(10,2) NOT NULL,
        commission_amount DECIMAL(10,2) NOT NULL,
        product_name VARCHAR(255),
        status VARCHAR(50) DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'refunded', 'cancelled')),
        referral_source VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create Payments table
    await client.query(`
      CREATE TABLE IF NOT EXISTS payments (
        id SERIAL PRIMARY KEY,
        influencer_id INTEGER REFERENCES influencers(id) ON DELETE CASCADE,
        amount DECIMAL(10,2) NOT NULL,
        status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'paid', 'rejected')),
        payment_method VARCHAR(50),
        transaction_id VARCHAR(100),
        notes TEXT,
        processed_by INTEGER REFERENCES users(id),
        processed_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create Analytics table for AI features
    await client.query(`
      CREATE TABLE IF NOT EXISTS analytics (
        id SERIAL PRIMARY KEY,
        influencer_id INTEGER REFERENCES influencers(id) ON DELETE CASCADE,
        date DATE NOT NULL,
        clicks INTEGER DEFAULT 0,
        conversions INTEGER DEFAULT 0,
        revenue DECIMAL(10,2) DEFAULT 0,
        predicted_sales DECIMAL(10,2),
        anomaly_score DECIMAL(5,2),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(influencer_id, date)
      )
    `);

    // Create Click Tracking table
    await client.query(`
      CREATE TABLE IF NOT EXISTS clicks (
        id SERIAL PRIMARY KEY,
        influencer_id INTEGER REFERENCES influencers(id) ON DELETE CASCADE,
        referral_code VARCHAR(50),
        ip_address VARCHAR(50),
        user_agent TEXT,
        source_url TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create Indexes for better performance
    await client.query(`CREATE INDEX IF NOT EXISTS idx_sales_influencer ON sales(influencer_id)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_sales_date ON sales(created_at)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_payments_influencer ON payments(influencer_id)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_analytics_date ON analytics(date)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_clicks_influencer ON clicks(influencer_id)`);

    await client.query('COMMIT');
    console.log('Database tables created successfully');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error creating database tables:', error);
    throw error;
  } finally {
    client.release();
  }
};

module.exports = { pool, initDatabase };