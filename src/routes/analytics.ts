// 📊 Analytics Routes
import express from 'express';
import * as db from '../database/db.js';

const router = express.Router();

// Track event
router.post('/track', (req, res) => {
    try {
        const { userId, eventType, eventCategory, eventData } = req.body;
        if (!eventType) {
            return res.status(400).json({ error: 'Missing eventType' });
        }
        db.trackEvent(userId || null, eventType, eventCategory, eventData);
        res.json({ success: true });
    } catch (error) {
        console.error('Error tracking event:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export default router;
