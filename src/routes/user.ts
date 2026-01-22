// 👤 User Routes - Profile & Stats Management
import express from 'express';
import * as db from '../database/db.js';

const router = express.Router();

// Get user profile
router.get('/profile/:userId', (req, res) => {
    try {
        const profile = db.getUserProfile(req.params.userId);
        if (!profile) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json(profile);
    } catch (error) {
        console.error('Error getting profile:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Update user profile
router.put('/profile/:userId', (req, res) => {
    try {
        const { username, avatar_id, language } = req.body;
        db.updateUser(req.params.userId, { username, avatar_id, language });
        const profile = db.getUserProfile(req.params.userId);
        res.json(profile);
    } catch (error) {
        console.error('Error updating profile:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get user stats
router.get('/stats/:userId', (req, res) => {
    try {
        const profile = db.getUserProfile(req.params.userId);
        if (!profile) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json({
            total_games: profile.total_games || 0,
            total_wins: profile.total_wins || 0,
            total_correct: profile.total_correct || 0,
            total_questions: profile.total_questions || 0,
            accuracy: profile.accuracy || 0,
            best_score: profile.best_score || 0,
            playtime_seconds: profile.playtime_seconds || 0,
            perfect_games: profile.perfect_games || 0,
            level: profile.level || 1,
            total_xp: profile.total_xp || 0,
            current_streak: profile.current_streak || 0,
            best_streak: profile.best_streak || 0,
        });
    } catch (error) {
        console.error('Error getting stats:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Update streak
router.post('/streak/:userId', (req, res) => {
    try {
        const result = db.updateStreak(req.params.userId);
        res.json(result);
    } catch (error) {
        console.error('Error updating streak:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Add coins
router.post('/coins/:userId', (req, res) => {
    try {
        const { amount } = req.body;
        if (!amount || typeof amount !== 'number') {
            return res.status(400).json({ error: 'Invalid amount' });
        }
        const newBalance = db.addCoins(req.params.userId, amount);
        res.json({ coins: newBalance });
    } catch (error) {
        console.error('Error adding coins:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Add XP
router.post('/xp/:userId', (req, res) => {
    try {
        const { amount } = req.body;
        if (!amount || typeof amount !== 'number') {
            return res.status(400).json({ error: 'Invalid amount' });
        }
        const result = db.addXP(req.params.userId, amount);
        res.json(result);
    } catch (error) {
        console.error('Error adding XP:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export default router;
