const express = require('express');
const { pool } = require('../models/database');
const router = express.Router();

// Generate random short code
function generateShortCode(length = 6) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

// POST /api/links - Create new short link
router.post('/', async (req, res) => {
    const { url, customCode } = req.body;
    
    // Validate URL
    try {
        new URL(url);
    } catch (err) {
        return res.status(400).json({ error: 'Invalid URL' });
    }
    
    // Validate custom code format (if provided)
    if (customCode && !/^[A-Za-z0-9]{1,10}$/.test(customCode)) {
        return res.status(400).json({ 
            error: 'Custom code can only contain letters and numbers (1-10 characters)' 
        });
    }
    
    const shortCode = customCode || generateShortCode();
    
    try {
        const result = await pool.query(
            'INSERT INTO links (short_code, target_url) VALUES ($1, $2) RETURNING *',
            [shortCode, url]
        );
        
        res.status(201).json({
            success: true,
            shortCode: result.rows[0].short_code,
            targetUrl: result.rows[0].target_url,
            shortUrl: `${process.env.BASE_URL}/${result.rows[0].short_code}`
        });
    } catch (err) {
    console.log('Database error details:', err);
    if (err.code === '23505') { // Unique violation
        return res.status(409).json({ error: 'Short code already exists' });
    }
    res.status(500).json({ error: 'Database error: ' + err.message });
}
});

// GET /api/links - Get all links
router.get('/', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM links ORDER BY created_at DESC'
        );
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: 'Database error' });
    }
});

// GET /api/links/:code - Get stats for a specific code
router.get('/:code', async (req, res) => {
    const { code } = req.params;
    
    try {
        const result = await pool.query(
            'SELECT * FROM links WHERE short_code = $1',
            [code]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Link not found' });
        }
        
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: 'Database error' });
    }
});

// DELETE /api/links/:code - Delete a link
router.delete('/:code', async (req, res) => {
    const { code } = req.params;
    
    try {
        const result = await pool.query(
            'DELETE FROM links WHERE short_code = $1 RETURNING *',
            [code]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Link not found' });
        }
        
        res.json({ success: true, message: 'Link deleted' });
    } catch (err) {
        res.status(500).json({ error: 'Database error' });
    }
});

module.exports = router;