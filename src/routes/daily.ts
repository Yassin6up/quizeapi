import { Router, Request, Response } from 'express';
import {
    getDailyChallenge,
    submitScore,
    getUser,
    hasSubmittedToday
} from '../database/db.js';

const router = Router();

// Anti-cheat constants
const MIN_TIME_MS = 5000;      // Minimum 5 seconds
const MAX_TIME_MS = 300000;    // Maximum 5 minutes

// GET /v1/daily/today - Get today's challenge
router.get('/today', (req: Request, res: Response) => {
    try {
        const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
        const challenge = getDailyChallenge(today);

        if (!challenge) {
            res.status(404).json({
                error: 'No daily challenge set for today',
                date: today,
            });
            return;
        }

        res.json({
            success: true,
            date: today,
            questionIds: challenge.questionIds,
            totalQuestions: challenge.questionIds.length,
        });
    } catch (error) {
        console.error('Error fetching daily challenge:', error);
        res.status(500).json({ error: 'Failed to fetch daily challenge' });
    }
});

// POST /v1/daily/submit - Submit score
router.post('/submit', (req: Request, res: Response) => {
    try {
        const { userId, score, timeMs } = req.body;
        const today = new Date().toISOString().split('T')[0];

        // Validate required fields
        if (!userId || score === undefined || !timeMs) {
            res.status(400).json({ error: 'userId, score, and timeMs are required' });
            return;
        }

        // Validate user exists
        const user = getUser(userId);
        if (!user) {
            res.status(404).json({ error: 'User not found' });
            return;
        }

        // Get today's challenge for validation
        const challenge = getDailyChallenge(today);
        if (!challenge) {
            res.status(400).json({ error: 'No daily challenge available today' });
            return;
        }

        // Anti-cheat validation
        if (timeMs < MIN_TIME_MS) {
            res.status(400).json({ error: 'Invalid submission: time too short' });
            return;
        }

        if (timeMs > MAX_TIME_MS) {
            res.status(400).json({ error: 'Invalid submission: time too long' });
            return;
        }

        if (score > challenge.questionIds.length) {
            res.status(400).json({ error: 'Invalid submission: score exceeds total questions' });
            return;
        }

        if (score < 0) {
            res.status(400).json({ error: 'Invalid submission: negative score' });
            return;
        }

        // Check if already submitted today
        if (hasSubmittedToday(userId, today)) {
            res.status(400).json({ error: 'Already submitted for today' });
            return;
        }

        // Submit score
        submitScore(userId, today, score, timeMs);

        res.status(201).json({
            success: true,
            message: 'Score submitted successfully',
        });
    } catch (error) {
        console.error('Error submitting score:', error);
        res.status(500).json({ error: 'Failed to submit score' });
    }
});

export default router;
