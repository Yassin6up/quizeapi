// ⚔️ Challenge Routes - Friend Challenges
import express from 'express';
import * as db from '../database/db.js';

const router = express.Router();

// Create a new challenge
router.post('/', (req, res) => {
    try {
        const { challengerId, challengedId, category, questionCount, questions } = req.body;
        if (!challengerId || !challengedId || !questions || !questions.length) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        const result = db.createChallenge({
            challengerId,
            challengedId,
            category,
            questionCount,
            questions
        });
        res.json(result);
    } catch (error) {
        console.error('Error creating challenge:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get received challenges
router.get('/received/:userId', (req, res) => {
    try {
        const challenges = db.getReceivedChallenges(req.params.userId);
        res.json(challenges);
    } catch (error) {
        console.error('Error getting challenges:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get sent challenges
router.get('/sent/:userId', (req, res) => {
    try {
        const challenges = db.getSentChallenges(req.params.userId);
        res.json(challenges);
    } catch (error) {
        console.error('Error getting challenges:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Accept a challenge
router.post('/:challengeId/accept', (req, res) => {
    try {
        const { userId } = req.body;
        const success = db.acceptChallenge(req.params.challengeId, userId);
        res.json({ success });
    } catch (error) {
        console.error('Error accepting challenge:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Submit challenge result
router.post('/:challengeId/complete', (req, res) => {
    try {
        const { userId, score, timeMs, correctAnswers } = req.body;
        if (!userId || score === undefined || !timeMs) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        const result = db.submitChallengeResult({
            challengeId: req.params.challengeId,
            userId,
            score,
            timeMs,
            correctAnswers
        });
        res.json(result);
    } catch (error) {
        console.error('Error submitting result:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export default router;
