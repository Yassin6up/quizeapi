import { Router, Request, Response } from 'express';
import { updatePushToken, getUser } from '../database/db.js';

const router = Router();

// POST /v1/push/token - Save Expo push token
router.post('/token', (req: Request, res: Response) => {
    try {
        const { userId, token } = req.body;

        if (!userId || !token) {
            res.status(400).json({ error: 'userId and token are required' });
            return;
        }

        // Validate user exists
        const user = getUser(userId);
        if (!user) {
            res.status(404).json({ error: 'User not found' });
            return;
        }

        // Validate token format
        if (!token.startsWith('ExponentPushToken[') && !token.startsWith('ExpoPushToken[')) {
            res.status(400).json({ error: 'Invalid Expo push token format' });
            return;
        }

        updatePushToken(userId, token);

        res.json({
            success: true,
            message: 'Push token saved successfully',
        });
    } catch (error) {
        console.error('Error saving push token:', error);
        res.status(500).json({ error: 'Failed to save push token' });
    }
});

export default router;
