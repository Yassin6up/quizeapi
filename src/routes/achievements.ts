// 🏆 Achievement Routes
import express from 'express';
import * as db from '../database/db.js';

const router = express.Router();

// Get all achievements
router.get('/', (_req, res) => {
    try {
        const achievements = db.getAchievements();
        res.json(achievements);
    } catch (error) {
        console.error('Error getting achievements:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get user achievements with progress
router.get('/user/:userId', (req, res) => {
    try {
        const achievements = db.getUserAchievements(req.params.userId);
        res.json(achievements);
    } catch (error) {
        console.error('Error getting user achievements:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Unlock achievement
router.post('/unlock', (req, res) => {
    try {
        const { userId, achievementId } = req.body;
        if (!userId || !achievementId) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        const result = db.unlockAchievement(userId, achievementId);
        res.json(result);
    } catch (error) {
        console.error('Error unlocking achievement:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Update achievement progress
router.post('/progress', (req, res) => {
    try {
        const { userId, achievementId, progress } = req.body;
        if (!userId || !achievementId || progress === undefined) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        db.updateAchievementProgress(userId, achievementId, progress);
        res.json({ success: true });
    } catch (error) {
        console.error('Error updating progress:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export default router;
