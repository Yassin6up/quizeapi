// 🎮 Game Routes - Game completion & results
import express from 'express';
import * as db from '../database/db.js';

const router = express.Router();

// Submit game result
router.post('/complete', (req, res) => {
    try {
        const {
            userId,
            mode,
            category,
            difficulty,
            score,
            correctAnswers,
            totalQuestions,
            timeMs,
            powerupsUsed
        } = req.body;

        if (!userId || !mode || score === undefined || !correctAnswers || !totalQuestions) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const result = db.saveGameResult({
            userId,
            mode,
            category,
            difficulty,
            score,
            correctAnswers,
            totalQuestions,
            timeMs,
            powerupsUsed
        });

        // Update streak
        const streakResult = db.updateStreak(userId);

        // Update leaderboards
        if (category) {
            db.updateLeaderboard(userId, category, 'daily', score, timeMs);
            db.updateLeaderboard(userId, category, 'weekly', score, timeMs);
            db.updateLeaderboard(userId, category, 'monthly', score, timeMs);
            db.updateLeaderboard(userId, category, 'all_time', score, timeMs);
        }
        db.updateLeaderboard(userId, null, 'daily', score, timeMs);
        db.updateLeaderboard(userId, null, 'weekly', score, timeMs);
        db.updateLeaderboard(userId, null, 'all_time', score, timeMs);

        // Track analytics
        db.trackEvent(userId, 'game_complete', mode, {
            category,
            difficulty,
            score,
            correctAnswers,
            totalQuestions,
            accuracy: (correctAnswers / totalQuestions * 100).toFixed(1)
        });

        res.json({
            success: true,
            xpEarned: result.xpEarned,
            coinsEarned: result.coinsEarned,
            streak: streakResult.newStreak,
            shieldUsed: streakResult.shieldUsed
        });
    } catch (error) {
        console.error('Error completing game:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get user game history
router.get('/history/:userId', (req, res) => {
    try {
        const { limit = 20 } = req.query;
        // This would need a new db function - simplified for now
        res.json({ games: [] });
    } catch (error) {
        console.error('Error getting history:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export default router;
