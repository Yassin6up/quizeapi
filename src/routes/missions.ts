// 📋 Missions Routes - Daily Missions
import express from 'express';
import * as db from '../database/db.js';

const router = express.Router();

// Get today's missions for user
router.get('/:userId', (req, res) => {
    try {
        const today = new Date().toISOString().split('T')[0];
        const missions = db.getUserMissions(req.params.userId, today);
        res.json(missions);
    } catch (error) {
        console.error('Error getting missions:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Update mission progress
router.post('/progress', (req, res) => {
    try {
        const { userId, missionId, progress, target } = req.body;
        if (!userId || !missionId || progress === undefined || !target) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        const today = new Date().toISOString().split('T')[0];
        db.updateMissionProgress(userId, missionId, today, progress, target);
        res.json({ success: true });
    } catch (error) {
        console.error('Error updating progress:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Claim mission reward
router.post('/claim', (req, res) => {
    try {
        const { userId, missionId } = req.body;
        if (!userId || !missionId) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        const today = new Date().toISOString().split('T')[0];
        const result = db.claimMissionReward(userId, missionId, today);
        res.json(result);
    } catch (error) {
        console.error('Error claiming reward:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export default router;
