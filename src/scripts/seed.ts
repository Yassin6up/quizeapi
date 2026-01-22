
import { initDatabase, db } from '../database/db.js';
import { v4 as uuidv4 } from 'uuid';

const BOT_USERS = [
    { username: 'QuizMaster', avatar: 'smart_owl', score: 1500, time: 45000 },
    { username: 'SpeedDemon', avatar: 'ninja_cat', score: 1450, time: 32000 },
    { username: 'Brainiac', avatar: 'einstein_dog', score: 1400, time: 50000 },
    { username: 'TriviaQueen', avatar: 'royal_cat', score: 1350, time: 40000 },
    { username: 'LuckyStar', avatar: 'gold_fish', score: 1200, time: 60000 },
    { username: 'PixelGamer', avatar: 'robot_dog', score: 1100, time: 42000 },
    { username: 'CoolCactus', avatar: 'cactus_jack', score: 950, time: 55000 },
    { username: 'DinoFan', avatar: 'dino_rex', score: 800, time: 65000 },
    { username: 'SpaceExplorer', avatar: 'alien_bob', score: 750, time: 70000 },
    { username: 'MysteryPlayer', avatar: 'detective_duck', score: 600, time: 80000 },
];

async function seed() {
    console.log('🌱 Seeding database...');

    // Initialize DB first
    await initDatabase();

    const today = new Date().toISOString().split('T')[0];

    // Clear existing daily scores for clean leaderboard (optional, maybe just add)
    // db.run('DELETE FROM daily_scores WHERE date = ?', [today]);

    for (const bot of BOT_USERS) {
        // 1. Create or get user
        let userId = uuidv4();

        // Check if user exists (by username for simplicity in seeding)
        const stmt = db.prepare('SELECT id FROM users WHERE username = ?');
        stmt.bind([bot.username]);
        if (stmt.step()) {
            userId = stmt.getAsObject().id as string;
            stmt.free();
            console.log(`User ${bot.username} exists, updating stats...`);
        } else {
            stmt.free();
            db.run(
                `INSERT INTO users (id, username, avatar_id, coins, gems, level, total_xp) 
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [userId, bot.username, bot.avatar, 5000, 100, Math.floor(Math.random() * 20) + 1, 1000]
            );
            console.log(`Created user ${bot.username}`);
        }

        // 2. Add Score
        try {
            db.run(
                `INSERT INTO daily_scores (id, user_id, date, score, time_taken)
                 VALUES (?, ?, ?, ?, ?)`,
                [uuidv4(), userId, today, bot.score, bot.time]
            );
            console.log(`Added score for ${bot.username}`);
        } catch (e) {
            console.log(`Score already exists for ${bot.username} today`);
        }

        // 3. Add owned avatar (the one they are using)
        try {
            db.run(
                `INSERT INTO user_avatars (id, user_id, avatar_id) VALUES (?, ?, ?)`,
                [uuidv4(), userId, bot.avatar]
            );
        } catch (e) {
            // Already owned
        }
    }

    // Export changes to file
    // Note: initDatabase calls saveDatabase internally on writes IF using the right methods,
    // but here we are using db.run directly. checking db.ts implementation...
    // The db logic in db.ts exports on saveDatabase() call.
    // We should call a save function if available, or manual export.
    // Looking at db.ts, saveDatabase is not exported... 
    // Wait, createUser calls saveDatabase().
    // We should probably expose saveDatabase or just rely on the fs sync if we can.

    const data = db.export();
    const fs = await import('fs');
    const path = await import('path');
    const DB_PATH = process.env.DATABASE_PATH || './data/trivia.db';
    fs.writeFileSync(DB_PATH, Buffer.from(data));

    console.log('✅ Database seeded successfully!');
}

seed().catch(console.error);
