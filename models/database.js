const { Pool } = require('pg');

const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'tinylink',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'root',
    ssl: false
});

console.log('🔍 Trying to connect to database...');

// Test connection
pool.query('SELECT NOW()', (err, res) => {
    if (err) {
        console.log('❌ Database connection failed:', err.message);
    } else {
        console.log('✅ Database connected successfully!');
    }
});

// Create links table
const createTable = async () => {
    const query = `
        CREATE TABLE IF NOT EXISTS links (
            id SERIAL PRIMARY KEY,
            short_code VARCHAR(10) UNIQUE NOT NULL,
            target_url TEXT NOT NULL,
            clicks INTEGER DEFAULT 0,
            last_clicked TIMESTAMP,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `;
    
    try {
        await pool.query(query);
        console.log('✅ Links table ready');
    } catch (err) {
        console.error('❌ Error creating table:', err.message);
    }
};

module.exports = { pool, createTable };