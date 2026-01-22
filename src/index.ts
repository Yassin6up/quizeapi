import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initDatabase } from './database/db.js';

// Load environment variables
dotenv.config();

// Import routes
import authRoutes from './routes/auth.js';
import pushRoutes from './routes/push.js';
import dailyRoutes from './routes/daily.js';
import leaderboardRoutes from './routes/leaderboard.js';
import adminRoutes from './routes/admin.js';
// New viral feature routes
import userRoutes from './routes/user.js';
import gameRoutes from './routes/game.js';
import achievementsRoutes from './routes/achievements.js';
import challengesRoutes from './routes/challenges.js';
import tournamentsRoutes from './routes/tournaments.js';
import powerupsRoutes from './routes/powerups.js';
import friendsRoutes from './routes/friends.js';
import missionsRoutes from './routes/missions.js';
import notificationsRoutes from './routes/notifications.js';
import analyticsRoutes from './routes/analytics.js';
import shareRoutes from './routes/share.js';
import shopRoutes from './routes/shop.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Request logging
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
    next();
});

// Health check
app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes - existing
app.use('/v1/auth', authRoutes);
app.use('/v1/push', pushRoutes);
app.use('/v1/daily', dailyRoutes);
app.use('/v1/leaderboard', leaderboardRoutes);
app.use('/v1/admin', adminRoutes);

// API Routes - new viral features
app.use('/v1/user', userRoutes);
app.use('/v1/game', gameRoutes);
app.use('/v1/achievements', achievementsRoutes);
app.use('/v1/challenges', challengesRoutes);
app.use('/v1/tournaments', tournamentsRoutes);
app.use('/v1/powerups', powerupsRoutes);
app.use('/v1/friends', friendsRoutes);
app.use('/v1/missions', missionsRoutes);
app.use('/v1/notifications', notificationsRoutes);
app.use('/v1/analytics', analyticsRoutes);
app.use('/v1/share', shareRoutes);
app.use('/v1/shop', shopRoutes);

// 404 handler
app.use((_req, res) => {
    res.status(404).json({ error: 'Not found' });
});

// Error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ error: 'Internal server error' });
});

import http from 'http';
import { initSocket } from './socket.js';

// ... (rest of imports)

// Initialize database and start server
async function start() {
    await initDatabase();

    const server = http.createServer(app);

    // Initialize Socket.io
    initSocket(server);

    server.listen(PORT, () => {
        console.log(`🚀 Trivia Backend running on port ${PORT}`);
        console.log(`🔌 Socket.io enabled`);
        console.log(`📝 API base URL: http://localhost:${PORT}/v1`);
        // ...
        console.log(`📊 Available endpoints:`);
        console.log(`   - /v1/auth (register, login)`);
        console.log(`   - /v1/user (profile, stats, streak)`);
        console.log(`   - /v1/game (complete game)`);
        console.log(`   - /v1/achievements (list, unlock)`);
        console.log(`   - /v1/challenges (create, accept, complete)`);
        console.log(`   - /v1/tournaments (list, join, score)`);
        console.log(`   - /v1/powerups (list, purchase, use)`);
        console.log(`   - /v1/friends (list, request, accept)`);
        console.log(`   - /v1/missions (daily, progress, claim)`);
        console.log(`   - /v1/notifications (list, read)`);
        console.log(`   - /v1/analytics (track events)`);
        console.log(`   - /v1/share (create links)`);
        console.log(`   - /v1/shop (purchase, display owned)`);
    });
}

start().catch(console.error);

export default app;
