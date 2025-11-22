const express = require('express');
const cors = require('cors');
const path = require('path');
const { createTable } = require('./models/database');
require('dotenv').config();

console.log('Database URL:', process.env.DATABASE_URL);
console.log('Password set:', process.env.DATABASE_URL ? 'Yes' : 'No');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize database
createTable();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Routes
app.use('/api/links', require('./routes/links'));

// Health check endpoint
app.get('/healthz', (req, res) => {
    res.status(200).json({
        ok: true,
        version: "1.0",
        timestamp: new Date().toISOString()
    });
});

// Stats page route
app.get('/code/:code', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'stats.html'));
});

// Redirect endpoint - /:code
app.get('/:code', async (req, res) => {
    const { code } = req.params;
    const { pool } = require('./models/database');
    
    try {
        const result = await pool.query(
            'SELECT target_url FROM links WHERE short_code = $1',
            [code]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Link not found' });
        }
        
        // Update click count and last clicked time
        await pool.query(
            'UPDATE links SET clicks = clicks + 1, last_clicked = CURRENT_TIMESTAMP WHERE short_code = $1',
            [code]
        );
        
        // Redirect to target URL
        res.redirect(302, result.rows[0].target_url);
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Dashboard route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 TinyLink server running on port ${PORT}`);
    console.log(`📍 Health check: http://localhost:${PORT}/healthz`);
    console.log(`📍 Dashboard: http://localhost:${PORT}/`);
});