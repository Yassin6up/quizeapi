// 🔔 Notification Routes
import express from 'express';
import * as db from '../database/db.js';

const router = express.Router();

// Get user notifications
router.get('/:userId', (req, res) => {
    try {
        const unreadOnly = req.query.unreadOnly === 'true';
        const notifications = db.getNotifications(req.params.userId, unreadOnly);
        res.json(notifications);
    } catch (error) {
        console.error('Error getting notifications:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Mark notification as read
router.put('/:notificationId/read', (req, res) => {
    try {
        db.markNotificationRead(req.params.notificationId);
        res.json({ success: true });
    } catch (error) {
        console.error('Error marking read:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Mark all notifications as read
router.put('/read-all/:userId', (req, res) => {
    try {
        db.markAllNotificationsRead(req.params.userId);
        res.json({ success: true });
    } catch (error) {
        console.error('Error marking all read:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export default router;
