// 💪 Power-Up Routes
import express from 'express';
import * as db from '../database/db.js';

const router = express.Router();

// Get all available power-ups
router.get('/', (_req, res) => {
    try {
        const powerups = db.getPowerups();
        res.json(powerups);
    } catch (error) {
        console.error('Error getting powerups:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get user's power-ups inventory
router.get('/user/:userId', (req, res) => {
    try {
        const powerups = db.getUserPowerups(req.params.userId);
        res.json(powerups);
    } catch (error) {
        console.error('Error getting user powerups:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Purchase power-up
router.post('/purchase', (req, res) => {
    try {
        const { userId, powerupId } = req.body;
        if (!userId || !powerupId) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        const success = db.purchasePowerup(userId, powerupId);
        if (success) {
            res.json({ success: true });
        } else {
            res.status(400).json({ error: 'Insufficient funds or invalid powerup' });
        }
    } catch (error) {
        console.error('Error purchasing powerup:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Use power-up
router.post('/use', (req, res) => {
    try {
        const { userId, powerupId } = req.body;
        if (!userId || !powerupId) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        const success = db.usePowerup(userId, powerupId);
        if (success) {
            res.json({ success: true });
        } else {
            res.status(400).json({ error: 'No powerup available' });
        }
    } catch (error) {
        console.error('Error using powerup:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export default router;
