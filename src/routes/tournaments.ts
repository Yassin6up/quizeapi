// 🏅 Tournament Routes
import express from 'express';
import * as db from '../database/db.js';

const router = express.Router();

// Get active tournaments
router.get('/active', (_req, res) => {
    try {
        const tournaments = db.getActiveTournaments();
        res.json(tournaments);
    } catch (error) {
        console.error('Error getting tournaments:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Join tournament
router.post('/:tournamentId/join', (req, res) => {
    try {
        const { userId } = req.body;
        if (!userId) {
            return res.status(400).json({ error: 'Missing userId' });
        }
        const success = db.joinTournament(req.params.tournamentId, userId);
        res.json({ success });
    } catch (error) {
        console.error('Error joining tournament:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Submit tournament score
router.post('/:tournamentId/score', (req, res) => {
    try {
        const { userId, score, timeMs } = req.body;
        if (!userId || score === undefined) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        db.submitTournamentScore(req.params.tournamentId, userId, score, timeMs);
        res.json({ success: true });
    } catch (error) {
        console.error('Error submitting score:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get tournament leaderboard
router.get('/:tournamentId/leaderboard', (req, res) => {
    try {
        const leaderboard = db.getTournamentLeaderboard(req.params.tournamentId);
        res.json(leaderboard);
    } catch (error) {
        console.error('Error getting leaderboard:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export default router;
