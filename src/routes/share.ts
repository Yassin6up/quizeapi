// 🔗 Share Routes - Viral Share Links
import express from 'express';
import * as db from '../database/db.js';

const router = express.Router();

// Create share link
router.post('/create', (req, res) => {
    try {
        const { userId, type, data } = req.body;
        if (!userId || !type) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        const linkId = db.createShareLink(userId, type, data);
        res.json({
            id: linkId,
            url: `https://quizgame.app/s/${linkId}`
        });
    } catch (error) {
        console.error('Error creating share link:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get share link data (and track click)
router.get('/:linkId', (req, res) => {
    try {
        const link = db.getShareLink(req.params.linkId);
        if (!link) {
            return res.status(404).json({ error: 'Link not found' });
        }
        res.json(link);
    } catch (error) {
        console.error('Error getting share link:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export default router;
