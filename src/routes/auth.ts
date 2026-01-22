import { Router, Request, Response } from 'express';
import { createUser, getUser, getUserByGoogleId, getUserProfile, linkGoogleAccount } from '../database/db.js';

const router = Router();

// POST /v1/auth/anonymous - Create anonymous user
router.post('/anonymous', (req: Request, res: Response) => {
    try {
        const { username, language } = req.body;
        const { id: userId } = createUser(username, language || 'en');

        res.status(201).json({
            success: true,
            userId,
            message: 'Anonymous user created successfully',
        });
    } catch (error) {
        console.error('Error creating user:', error);
        res.status(500).json({ error: 'Failed to create user' });
    }
});

// GET /v1/auth/user/:id - Get user info (for validation)
router.get('/user/:id', (req: Request, res: Response) => {
    try {
        const user = getUser(req.params.id);

        if (!user) {
            res.status(404).json({ error: 'User not found' });
            return;
        }

        res.json({
            success: true,
            user: {
                id: user.id,
                username: user.username,
                language: user.language,
                createdAt: user.created_at,
            },
        });
    } catch (error) {
        console.error('Error fetching user:', error);
        res.status(500).json({ error: 'Failed to fetch user' });
    }
});

// Google Auth
router.post('/google', async (req, res) => {
    try {
        const { googleId, email, currentUserId } = req.body;

        if (!googleId || !email) {
            res.status(400).json({ error: 'Missing googleId or email' });
            return;
        }

        console.log(`[Auth] Google Login: ${email} (${googleId})`);

        // 1. Check if user with this googleId exists
        const existingUser = getUserByGoogleId(googleId);

        if (existingUser) {
            console.log(`[Auth] Existing user found: ${existingUser.id}`);
            // User exists, return this user's profile (RESTORE)
            const profile = getUserProfile(existingUser.id);
            res.json({
                user: profile,
                action: 'restored'
            });
            return;
        }

        // 2. If no existing user, link to current guest account
        if (currentUserId) {
            const currentUser = getUser(currentUserId);
            if (currentUser) {
                console.log(`[Auth] Linking to current user: ${currentUserId}`);
                linkGoogleAccount(currentUserId, googleId, email);
                const profile = getUserProfile(currentUserId);
                res.json({
                    user: profile,
                    action: 'linked'
                });
                return;
            }
        }

        // 3. Fallback: Create new user if no current guest
        console.log(`[Auth] Creating new user for Google`);
        const { id } = createUser(email.split('@')[0]); // Use part of email as username
        linkGoogleAccount(id, googleId, email);
        const profile = getUserProfile(id);

        res.json({
            user: profile,
            action: 'created'
        });

    } catch (error) {
        console.error('[Auth] Error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export default router;
