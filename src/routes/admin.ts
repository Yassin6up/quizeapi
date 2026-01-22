import { Router, Request, Response } from 'express';
import { adminAuth } from '../middleware/adminAuth.js';
import { setDailyChallenge, getDailyChallenge, getLeaderboard } from '../database/db.js';
import { sendPushToAll, sendDailyReminder } from '../services/pushService.js';

const router = Router();

// All admin routes require authentication
router.use(adminAuth);

// POST /v1/admin/login - Validate admin credentials
router.post('/login', (_req: Request, res: Response) => {
    // If we got here, authentication passed
    res.json({ success: true, message: 'Admin authenticated successfully' });
});

// POST /v1/admin/daily-challenge - Set daily challenge
router.post('/daily-challenge', (req: Request, res: Response) => {
    try {
        const { date, questionIds } = req.body;

        if (!date || !questionIds || !Array.isArray(questionIds)) {
            res.status(400).json({ error: 'date and questionIds array are required' });
            return;
        }

        // Validate date format
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD' });
            return;
        }

        if (questionIds.length === 0) {
            res.status(400).json({ error: 'questionIds cannot be empty' });
            return;
        }

        setDailyChallenge(date, questionIds);

        res.json({
            success: true,
            message: `Daily challenge set for ${date}`,
            questionCount: questionIds.length,
        });
    } catch (error) {
        console.error('Error setting daily challenge:', error);
        res.status(500).json({ error: 'Failed to set daily challenge' });
    }
});

// GET /v1/admin/daily-challenge/:date - Get specific daily challenge
router.get('/daily-challenge/:date', (req: Request, res: Response) => {
    try {
        const { date } = req.params;

        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD' });
            return;
        }

        const challenge = getDailyChallenge(date);

        if (!challenge) {
            res.status(404).json({ error: 'No challenge found for this date' });
            return;
        }

        res.json({
            success: true,
            date,
            questionIds: challenge.questionIds,
        });
    } catch (error) {
        console.error('Error fetching daily challenge:', error);
        res.status(500).json({ error: 'Failed to fetch daily challenge' });
    }
});

// GET /v1/admin/leaderboard/:date - Get leaderboard for admin view
router.get('/leaderboard/:date', (req: Request, res: Response) => {
    try {
        const { date } = req.params;

        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD' });
            return;
        }

        const leaderboard = getLeaderboard(date, 100);

        res.json({
            success: true,
            date,
            leaderboard: leaderboard.map((entry: any) => ({
                rank: entry.rank,
                userId: entry.user_id,
                username: entry.username || 'Anonymous',
                score: entry.score,
                timeMs: entry.time_taken,
                createdAt: entry.created_at,
            })),
        });
    } catch (error) {
        console.error('Error fetching leaderboard:', error);
        res.status(500).json({ error: 'Failed to fetch leaderboard' });
    }
});

// POST /v1/admin/push/broadcast - Send push to all users
router.post('/push/broadcast', async (req: Request, res: Response) => {
    try {
        const { title, body, data } = req.body;

        if (!title || !body) {
            res.status(400).json({ error: 'title and body are required' });
            return;
        }

        const result = await sendPushToAll({ title, body, data });

        res.json({
            success: true,
            message: 'Push notification sent',
            stats: result,
        });
    } catch (error) {
        console.error('Error sending push notification:', error);
        res.status(500).json({ error: 'Failed to send push notification' });
    }
});

// POST /v1/admin/push/daily-reminder - Send daily reminder
router.post('/push/daily-reminder', async (_req: Request, res: Response) => {
    try {
        await sendDailyReminder();

        res.json({
            success: true,
            message: 'Daily reminder sent',
        });
    } catch (error) {
        console.error('Error sending daily reminder:', error);
        res.status(500).json({ error: 'Failed to send daily reminder' });
    }
});

export default router;
