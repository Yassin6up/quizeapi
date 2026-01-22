// 👥 Friends Routes
import express from 'express';
import * as db from '../database/db.js';

const router = express.Router();

// Get friends list
router.get('/:userId', (req, res) => {
    try {
        const friends = db.getFriends(req.params.userId);
        res.json(friends);
    } catch (error) {
        console.error('Error getting friends:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get pending friend requests
router.get('/requests/:userId', (req, res) => {
    try {
        const requests = db.getPendingFriendRequests(req.params.userId);
        res.json(requests);
    } catch (error) {
        console.error('Error getting requests:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Send friend request
router.post('/request', (req, res) => {
    try {
        const { userId, friendId } = req.body;
        if (!userId || !friendId) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        const result = db.sendFriendRequest(userId, friendId);
        res.json(result);
    } catch (error) {
        console.error('Error sending request:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Accept friend request
router.post('/accept', (req, res) => {
    try {
        const { requestId, userId } = req.body;
        if (!requestId || !userId) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        const success = db.acceptFriendRequest(requestId, userId);
        res.json({ success });
    } catch (error) {
        console.error('Error accepting request:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Remove friend
router.delete('/', (req, res) => {
    try {
        const { userId, friendId } = req.body;
        if (!userId || !friendId) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        const success = db.removeFriend(userId, friendId);
        res.json({ success });
    } catch (error) {
        console.error('Error removing friend:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export default router;
