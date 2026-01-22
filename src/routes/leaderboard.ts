import { Router, Request, Response } from 'express';
import { getLeaderboard } from '../database/db.js';

const router = Router();

// GET /v1/leaderboard/daily - Get daily leaderboard
router.get('/daily', (req: Request, res: Response) => {
    try {
        const { date } = req.query;

        // Default to today if no date provided
        const targetDate = date as string || new Date().toISOString().split('T')[0];

        // Validate date format
        if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
            res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD' });
            return;
        }

        const leaderboard = getLeaderboard(targetDate, 100);

        // Format response
        const rankedLeaderboard = leaderboard.map((entry: any) => ({
            rank: entry.rank,
            userId: entry.user_id,
            username: entry.username || 'Anonymous',
            avatarId: entry.avatar_id,
            score: entry.score,
            timeMs: entry.time_taken,
            createdAt: entry.created_at,
        }));

        res.json({
            success: true,
            date: targetDate,
            leaderboard: rankedLeaderboard,
            totalEntries: rankedLeaderboard.length,
        });
    } catch (error) {
        console.error('Error fetching leaderboard:', error);
        res.status(500).json({ error: 'Failed to fetch leaderboard' });
    }
});

export default router;
