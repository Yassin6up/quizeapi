import { Router, Request, Response } from 'express';
import { purchaseAvatar, getOwnedAvatars } from '../database/db.js';

const router = Router();

// POST /v1/shop/purchase-avatar
router.post('/purchase-avatar', (req: Request, res: Response) => {
    try {
        const { userId, avatarId, price } = req.body;

        if (!userId || !avatarId || price === undefined) {
            res.status(400).json({ error: 'Missing required fields' });
            return;
        }

        const result = purchaseAvatar(userId, avatarId, price);

        if (result.success) {
            res.json({ success: true, remainingCoins: result.remainingCoins });
        } else {
            res.status(400).json({ error: result.message });
        }
    } catch (error) {
        console.error('Error purchasing avatar:', error);
        res.status(500).json({ error: 'Failed to purchase avatar' });
    }
});

// GET /v1/shop/owned-avatars/:userId
router.get('/owned-avatars/:userId', (req: Request, res: Response) => {
    try {
        const { userId } = req.params;
        const ownedAvatars = getOwnedAvatars(userId);
        res.json({ ownedAvatars });
    } catch (error) {
        console.error('Error fetching owned avatars:', error);
        res.status(500).json({ error: 'Failed to fetch owned avatars' });
    }
});

export default router;
