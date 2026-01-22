// 🔧 Extended Database Operations for Viral Features
// Adds operations for achievements, challenges, tournaments, power-ups, friends, missions, analytics

import initSqlJs, { Database as SqlJsDatabase } from 'sql.js';
import { v4 as uuidv4 } from 'uuid';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let db: SqlJsDatabase;

const DB_PATH = process.env.DATABASE_PATH || './data/trivia.db';

// Ensure data directory exists
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}

// Initialize database with all tables
export async function initDatabase(): Promise<void> {
    const SQL = await initSqlJs();

    // Load existing database or create new one
    if (fs.existsSync(DB_PATH)) {
        const buffer = fs.readFileSync(DB_PATH);
        db = new SQL.Database(buffer);
    } else {
        db = new SQL.Database();
    }

    // ============ CORE TABLES ============
    db.run(`
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            username TEXT,
            created_at TEXT DEFAULT (datetime('now')),
            push_token TEXT,
            language TEXT DEFAULT 'en',
            avatar_id TEXT DEFAULT 'default',
            level INTEGER DEFAULT 1,
            total_xp INTEGER DEFAULT 0,
            coins INTEGER DEFAULT 0,
            gems INTEGER DEFAULT 0,
            tickets INTEGER DEFAULT 0,
            current_streak INTEGER DEFAULT 0,
            best_streak INTEGER DEFAULT 0,
            last_played_date TEXT,
            streak_shields INTEGER DEFAULT 1,
            is_premium INTEGER DEFAULT 0,
            elo_rating INTEGER DEFAULT 1000,
            rank_tier TEXT DEFAULT 'bronze',
            email TEXT,
            googleId TEXT UNIQUE
        )
    `);

    // Auto-migration for new columns
    try {
        db.run("ALTER TABLE users ADD COLUMN email TEXT");
    } catch (e) { /* Column likely exists */ }

    try {
        db.run("ALTER TABLE users ADD COLUMN coins INTEGER DEFAULT 0");
    } catch (e) { /* Column likely exists */ }

    try {
        db.run("ALTER TABLE users ADD COLUMN gems INTEGER DEFAULT 0");
    } catch (e) { /* Column likely exists */ }

    try {
        db.run("ALTER TABLE users ADD COLUMN level INTEGER DEFAULT 1");
    } catch (e) { /* Column likely exists */ }

    try {
        db.run("ALTER TABLE users ADD COLUMN total_xp INTEGER DEFAULT 0");
    } catch (e) { /* Column likely exists */ }

    try {
        db.run("ALTER TABLE users ADD COLUMN googleId TEXT UNIQUE");
    } catch (e) { /* Column likely exists */ }

    try {
        db.run("ALTER TABLE users ADD COLUMN avatar_id TEXT DEFAULT 'default'");
    } catch (e) { /* Column likely exists */ }


    // ============ USER STATS ============
    db.run(`
        CREATE TABLE IF NOT EXISTS user_stats (
            user_id TEXT PRIMARY KEY,
            total_games INTEGER DEFAULT 0,
            total_wins INTEGER DEFAULT 0,
            total_correct INTEGER DEFAULT 0,
            total_questions INTEGER DEFAULT 0,
            accuracy REAL DEFAULT 0.0,
            best_score INTEGER DEFAULT 0,
            best_time INTEGER DEFAULT 0,
            favorite_category TEXT,
            playtime_seconds INTEGER DEFAULT 0,
            perfect_games INTEGER DEFAULT 0,
            created_at TEXT DEFAULT (datetime('now')),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
    `);

    // ============ AVATARS ============
    db.run(`
        CREATE TABLE IF NOT EXISTS user_avatars (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            avatar_id TEXT NOT NULL,
            purchased_at TEXT DEFAULT (datetime('now')),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            UNIQUE(user_id, avatar_id)
        )
    `);

    // ============ DAILY CHALLENGES ============
    db.run(`
        CREATE TABLE IF NOT EXISTS daily_challenges (
            date TEXT PRIMARY KEY,
            question_ids TEXT NOT NULL,
            created_at TEXT DEFAULT (datetime('now'))
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS daily_scores (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            date TEXT NOT NULL,
            score INTEGER NOT NULL,
            time_taken INTEGER,
            created_at TEXT DEFAULT (datetime('now')),
            FOREIGN KEY (user_id) REFERENCES users(id),
            UNIQUE(user_id, date)
        )
    `);

    // ============ ACHIEVEMENTS ============
    db.run(`
        CREATE TABLE IF NOT EXISTS achievements (
            id TEXT PRIMARY KEY,
            name_en TEXT NOT NULL,
            name_ar TEXT,
            description_en TEXT,
            description_ar TEXT,
            icon TEXT,
            rarity TEXT DEFAULT 'common',
            category TEXT,
            points INTEGER DEFAULT 10,
            reward_coins INTEGER DEFAULT 0,
            reward_gems INTEGER DEFAULT 0,
            unlock_criteria TEXT,
            created_at TEXT DEFAULT (datetime('now'))
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS user_achievements (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            achievement_id TEXT NOT NULL,
            progress INTEGER DEFAULT 0,
            unlocked INTEGER DEFAULT 0,
            unlocked_at TEXT,
            created_at TEXT DEFAULT (datetime('now')),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (achievement_id) REFERENCES achievements(id),
            UNIQUE(user_id, achievement_id)
        )
    `);

    // ============ CHALLENGES ============
    db.run(`
        CREATE TABLE IF NOT EXISTS challenges (
            id TEXT PRIMARY KEY,
            challenger_id TEXT NOT NULL,
            challenged_id TEXT NOT NULL,
            category TEXT,
            difficulty TEXT,
            question_count INTEGER DEFAULT 10,
            questions TEXT,
            status TEXT DEFAULT 'pending',
            expires_at TEXT,
            created_at TEXT DEFAULT (datetime('now')),
            completed_at TEXT,
            FOREIGN KEY (challenger_id) REFERENCES users(id),
            FOREIGN KEY (challenged_id) REFERENCES users(id)
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS challenge_results (
            id TEXT PRIMARY KEY,
            challenge_id TEXT NOT NULL,
            user_id TEXT NOT NULL,
            score INTEGER NOT NULL,
            time_ms INTEGER NOT NULL,
            correct_answers INTEGER,
            completed_at TEXT DEFAULT (datetime('now')),
            FOREIGN KEY (challenge_id) REFERENCES challenges(id) ON DELETE CASCADE,
            FOREIGN KEY (user_id) REFERENCES users(id),
            UNIQUE(challenge_id, user_id)
        )
    `);

    // ============ TOURNAMENTS ============
    db.run(`
        CREATE TABLE IF NOT EXISTS tournaments (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            description TEXT,
            category TEXT,
            difficulty TEXT,
            start_date TEXT NOT NULL,
            end_date TEXT NOT NULL,
            entry_fee_coins INTEGER DEFAULT 0,
            prize_pool_coins INTEGER DEFAULT 0,
            prize_pool_gems INTEGER DEFAULT 0,
            max_participants INTEGER,
            question_count INTEGER DEFAULT 20,
            status TEXT DEFAULT 'upcoming',
            created_at TEXT DEFAULT (datetime('now'))
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS tournament_entries (
            id TEXT PRIMARY KEY,
            tournament_id TEXT NOT NULL,
            user_id TEXT NOT NULL,
            score INTEGER DEFAULT 0,
            time_ms INTEGER DEFAULT 0,
            rank INTEGER,
            prize_coins INTEGER DEFAULT 0,
            prize_gems INTEGER DEFAULT 0,
            submitted_at TEXT,
            created_at TEXT DEFAULT (datetime('now')),
            FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE,
            FOREIGN KEY (user_id) REFERENCES users(id),
            UNIQUE(tournament_id, user_id)
        )
    `);

    // ============ LEADERBOARDS ============
    db.run(`
        CREATE TABLE IF NOT EXISTS leaderboards (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            category TEXT,
            period TEXT NOT NULL,
            score INTEGER NOT NULL,
            time_ms INTEGER,
            rank INTEGER,
            period_start TEXT,
            period_end TEXT,
            updated_at TEXT DEFAULT (datetime('now')),
            FOREIGN KEY (user_id) REFERENCES users(id),
            UNIQUE(user_id, category, period, period_start)
        )
    `);

    // ============ POWER-UPS ============
    db.run(`
        CREATE TABLE IF NOT EXISTS powerups (
            id TEXT PRIMARY KEY,
            name_en TEXT NOT NULL,
            name_ar TEXT,
            description_en TEXT,
            description_ar TEXT,
            type TEXT NOT NULL,
            price_coins INTEGER DEFAULT 0,
            price_gems INTEGER DEFAULT 0,
            icon TEXT,
            is_active INTEGER DEFAULT 1,
            created_at TEXT DEFAULT (datetime('now'))
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS user_powerups (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            powerup_id TEXT NOT NULL,
            quantity INTEGER DEFAULT 0,
            created_at TEXT DEFAULT (datetime('now')),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (powerup_id) REFERENCES powerups(id),
            UNIQUE(user_id, powerup_id)
        )
    `);

    // ============ FRIENDS ============
    db.run(`
        CREATE TABLE IF NOT EXISTS friends (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            friend_id TEXT NOT NULL,
            status TEXT DEFAULT 'pending',
            created_at TEXT DEFAULT (datetime('now')),
            accepted_at TEXT,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (friend_id) REFERENCES users(id) ON DELETE CASCADE,
            UNIQUE(user_id, friend_id)
        )
    `);

    // ============ NOTIFICATIONS ============
    db.run(`
        CREATE TABLE IF NOT EXISTS notifications (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            type TEXT NOT NULL,
            title TEXT,
            message TEXT,
            data TEXT,
            read INTEGER DEFAULT 0,
            created_at TEXT DEFAULT (datetime('now')),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
    `);

    // ============ DAILY MISSIONS ============
    db.run(`
        CREATE TABLE IF NOT EXISTS daily_missions (
            id TEXT PRIMARY KEY,
            date TEXT UNIQUE NOT NULL,
            missions TEXT NOT NULL,
            created_at TEXT DEFAULT (datetime('now'))
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS user_missions (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            mission_id TEXT NOT NULL,
            mission_date TEXT NOT NULL,
            progress INTEGER DEFAULT 0,
            target INTEGER NOT NULL,
            completed INTEGER DEFAULT 0,
            reward_coins INTEGER DEFAULT 0,
            reward_gems INTEGER DEFAULT 0,
            claimed INTEGER DEFAULT 0,
            completed_at TEXT,
            created_at TEXT DEFAULT (datetime('now')),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            UNIQUE(user_id, mission_id, mission_date)
        )
    `);

    // ============ SHARE LINKS ============
    db.run(`
        CREATE TABLE IF NOT EXISTS share_links (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            type TEXT NOT NULL,
            data TEXT,
            clicks INTEGER DEFAULT 0,
            conversions INTEGER DEFAULT 0,
            created_at TEXT DEFAULT (datetime('now')),
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    `);

    // ============ ANALYTICS ============
    db.run(`
        CREATE TABLE IF NOT EXISTS analytics (
            id TEXT PRIMARY KEY,
            user_id TEXT,
            event_type TEXT NOT NULL,
            event_category TEXT,
            event_data TEXT,
            session_id TEXT,
            created_at TEXT DEFAULT (datetime('now')),
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    `);

    // ============ GAME RESULTS ============
    db.run(`
        CREATE TABLE IF NOT EXISTS game_results (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            mode TEXT NOT NULL,
            category TEXT,
            difficulty TEXT,
            score INTEGER NOT NULL,
            correct_answers INTEGER NOT NULL,
            total_questions INTEGER NOT NULL,
            time_ms INTEGER,
            powerups_used TEXT,
            xp_earned INTEGER DEFAULT 0,
            coins_earned INTEGER DEFAULT 0,
            created_at TEXT DEFAULT (datetime('now')),
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    `);

    // ============ MULTIPLAYER MATCHES ============
    db.run(`
        CREATE TABLE IF NOT EXISTS multiplayer_matches (
            id TEXT PRIMARY KEY,
            player1_id TEXT NOT NULL,
            player2_id TEXT,
            winner_id TEXT,
            category TEXT,
            player1_score INTEGER DEFAULT 0,
            player2_score INTEGER DEFAULT 0,
            player1_time_ms INTEGER,
            player2_time_ms INTEGER,
            status TEXT DEFAULT 'matchmaking',
            questions TEXT,
            started_at TEXT,
            completed_at TEXT,
            created_at TEXT DEFAULT (datetime('now')),
            FOREIGN KEY (player1_id) REFERENCES users(id),
            FOREIGN KEY (player2_id) REFERENCES users(id)
        )
    `);

    // Create indexes for performance
    db.run(`CREATE INDEX IF NOT EXISTS idx_scores_date ON daily_scores(date)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_scores_user ON daily_scores(user_id)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_user_achievements_user ON user_achievements(user_id)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_challenges_challenger ON challenges(challenger_id)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_challenges_challenged ON challenges(challenged_id, status)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_tournament_entries_tournament ON tournament_entries(tournament_id)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_friends_user ON friends(user_id, status)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, read)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_game_results_user ON game_results(user_id)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_analytics_user ON analytics(user_id)`);

    saveDatabase();
    console.log('Database initialized with viral features');
}

// Save database to file
function saveDatabase(): void {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_PATH, buffer);
}

// ============ USER OPERATIONS ============
export function createUser(username?: string, language: string = 'en'): { id: string } {
    const id = uuidv4();
    db.run(
        `INSERT INTO users (id, username, language, coins, gems, streak_shields) VALUES (?, ?, ?, 100, 5, 1)`,
        [id, username || null, language]
    );
    // Create user stats entry
    db.run(`INSERT INTO user_stats (user_id) VALUES (?)`, [id]);
    saveDatabase();
    return { id };
}

export function getUser(id: string): any {
    const stmt = db.prepare('SELECT * FROM users WHERE id = ?');
    stmt.bind([id]);
    if (stmt.step()) {
        const row = stmt.getAsObject();
        stmt.free();
        return row;
    }
    stmt.free();
    return null;
}

export function getUserProfile(userId: string): any {
    const stmt = db.prepare(`
        SELECT u.*, us.total_games, us.total_wins, us.total_correct, us.total_questions, 
               us.accuracy, us.best_score, us.playtime_seconds, us.perfect_games
        FROM users u
        LEFT JOIN user_stats us ON u.id = us.user_id
        WHERE u.id = ?
    `);
    stmt.bind([userId]);
    if (stmt.step()) {
        const row = stmt.getAsObject();
        stmt.free();
        return row;
    }
    stmt.free();
    return null;
}

export function updateUser(userId: string, data: Partial<{
    username: string;
    avatar_id: string;
    language: string;
}>): void {
    const updates: string[] = [];
    const values: any[] = [];

    if (data.username !== undefined) {
        updates.push('username = ?');
        values.push(data.username);
    }
    if (data.avatar_id !== undefined) {
        updates.push('avatar_id = ?');
        values.push(data.avatar_id);
    }
    if (data.language !== undefined) {
        updates.push('language = ?');
        values.push(data.language);
    }

    if (updates.length > 0) {
        values.push(userId);
        db.run(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, values);
        saveDatabase();
    }
}

export function addCoins(userId: string, amount: number): number {
    db.run('UPDATE users SET coins = coins + ? WHERE id = ?', [amount, userId]);
    saveDatabase();
    const user = getUser(userId);
    return user?.coins || 0;
}

export function addGems(userId: string, amount: number): number {
    db.run('UPDATE users SET gems = gems + ? WHERE id = ?', [amount, userId]);
    saveDatabase();
    const user = getUser(userId);
    return user?.gems || 0;
}

export function addXP(userId: string, amount: number): { newLevel: number; leveledUp: boolean; totalXP: number } {
    const user = getUser(userId);
    if (!user) return { newLevel: 1, leveledUp: false, totalXP: 0 };

    const newTotalXP = (user.total_xp || 0) + amount;
    const newLevel = calculateLevel(newTotalXP);
    const leveledUp = newLevel > (user.level || 1);

    db.run('UPDATE users SET total_xp = ?, level = ? WHERE id = ?', [newTotalXP, newLevel, userId]);

    // Award level-up rewards
    if (leveledUp) {
        const reward = getLevelReward(newLevel);
        if (reward.coins > 0) addCoins(userId, reward.coins);
        if (reward.gems > 0) addGems(userId, reward.gems);
    }

    saveDatabase();
    return { newLevel, leveledUp, totalXP: newTotalXP };
}

function calculateLevel(totalXP: number): number {
    // Level formula: 100 * level^1.5 XP per level
    let level = 1;
    let xpForLevel = 100;
    let totalNeeded = 0;

    while (totalNeeded + xpForLevel <= totalXP) {
        totalNeeded += xpForLevel;
        level++;
        xpForLevel = Math.floor(100 * Math.pow(level, 1.5));
    }

    return level;
}

function getLevelReward(level: number): { coins: number; gems: number } {
    if (level % 10 === 0) return { coins: 1000, gems: 50 }; // Milestone levels
    if (level % 5 === 0) return { coins: 500, gems: 20 };
    return { coins: 100, gems: 5 };
}

export function updateStreak(userId: string): { newStreak: number; shieldUsed: boolean } {
    const user = getUser(userId);
    if (!user) return { newStreak: 0, shieldUsed: false };

    const today = new Date().toISOString().split('T')[0];
    const lastPlayed = user.last_played_date;

    if (lastPlayed === today) {
        return { newStreak: user.current_streak, shieldUsed: false };
    }

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    let newStreak = 1;
    let shieldUsed = false;

    if (lastPlayed === yesterdayStr) {
        newStreak = user.current_streak + 1;
    } else if (user.streak_shields > 0 && user.current_streak > 0) {
        // Use streak shield
        newStreak = user.current_streak;
        shieldUsed = true;
        db.run('UPDATE users SET streak_shields = streak_shields - 1 WHERE id = ?', [userId]);
    }

    const bestStreak = Math.max(newStreak, user.best_streak || 0);

    db.run(`UPDATE users SET current_streak = ?, best_streak = ?, last_played_date = ? WHERE id = ?`,
        [newStreak, bestStreak, today, userId]);
    saveDatabase();

    return { newStreak, shieldUsed };
}

// ============ GAME RESULTS ============
export function saveGameResult(data: {
    userId: string;
    mode: string;
    category?: string;
    difficulty?: string;
    score: number;
    correctAnswers: number;
    totalQuestions: number;
    timeMs?: number;
    powerupsUsed?: string[];
}): { id: string; xpEarned: number; coinsEarned: number } {
    const id = uuidv4();

    // Calculate XP and coins
    const baseXP = data.correctAnswers * 10;
    const accuracyBonus = (data.correctAnswers / data.totalQuestions) >= 0.9 ? 50 : 0;
    const perfectBonus = data.correctAnswers === data.totalQuestions ? 100 : 0;
    const xpEarned = baseXP + accuracyBonus + perfectBonus;

    const baseCoins = data.correctAnswers * 5;
    const coinsEarned = baseCoins + (perfectBonus > 0 ? 50 : 0);

    db.run(`
        INSERT INTO game_results (id, user_id, mode, category, difficulty, score, correct_answers, 
            total_questions, time_ms, powerups_used, xp_earned, coins_earned)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [id, data.userId, data.mode, data.category || null, data.difficulty || null,
        data.score, data.correctAnswers, data.totalQuestions, data.timeMs || null,
        data.powerupsUsed ? JSON.stringify(data.powerupsUsed) : null, xpEarned, coinsEarned]);

    // Update user stats
    db.run(`
        UPDATE user_stats SET 
            total_games = total_games + 1,
            total_correct = total_correct + ?,
            total_questions = total_questions + ?,
            best_score = MAX(best_score, ?),
            perfect_games = perfect_games + ?,
            accuracy = CAST((total_correct + ?) AS REAL) / (total_questions + ?)
        WHERE user_id = ?
    `, [data.correctAnswers, data.totalQuestions, data.score,
    data.correctAnswers === data.totalQuestions ? 1 : 0,
    data.correctAnswers, data.totalQuestions, data.userId]);

    // Add XP and coins
    addXP(data.userId, xpEarned);
    addCoins(data.userId, coinsEarned);

    saveDatabase();
    return { id, xpEarned, coinsEarned };
}

// ============ ACHIEVEMENTS ============
export function getAchievements(): any[] {
    const stmt = db.prepare('SELECT * FROM achievements ORDER BY category, rarity');
    const results: any[] = [];
    while (stmt.step()) {
        results.push(stmt.getAsObject());
    }
    stmt.free();
    return results;
}

export function getUserAchievements(userId: string): any[] {
    const stmt = db.prepare(`
        SELECT a.*, ua.progress, ua.unlocked, ua.unlocked_at
        FROM achievements a
        LEFT JOIN user_achievements ua ON a.id = ua.achievement_id AND ua.user_id = ?
        ORDER BY a.category, a.rarity
    `);
    stmt.bind([userId]);
    const results: any[] = [];
    while (stmt.step()) {
        results.push(stmt.getAsObject());
    }
    stmt.free();
    return results;
}

export function unlockAchievement(userId: string, achievementId: string): { unlocked: boolean; coins: number; gems: number } {
    const stmt = db.prepare('SELECT * FROM achievements WHERE id = ?');
    stmt.bind([achievementId]);
    if (!stmt.step()) {
        stmt.free();
        return { unlocked: false, coins: 0, gems: 0 };
    }
    const achievement = stmt.getAsObject();
    stmt.free();

    // Check if already unlocked
    const checkStmt = db.prepare('SELECT unlocked FROM user_achievements WHERE user_id = ? AND achievement_id = ?');
    checkStmt.bind([userId, achievementId]);
    if (checkStmt.step()) {
        const existing = checkStmt.getAsObject();
        checkStmt.free();
        if (existing.unlocked) {
            return { unlocked: false, coins: 0, gems: 0 };
        }
    } else {
        checkStmt.free();
    }

    // Unlock achievement
    const now = new Date().toISOString();
    db.run(`
        INSERT OR REPLACE INTO user_achievements (id, user_id, achievement_id, progress, unlocked, unlocked_at)
        VALUES (?, ?, ?, 100, 1, ?)
    `, [uuidv4(), userId, achievementId, now]);

    const coins = achievement.reward_coins as number || 0;
    const gems = achievement.reward_gems as number || 0;

    if (coins > 0) addCoins(userId, coins);
    if (gems > 0) addGems(userId, gems);

    // Create notification
    createNotification(userId, 'achievement', 'Achievement Unlocked!', achievement.name_en as string, { achievementId });

    saveDatabase();
    return { unlocked: true, coins, gems };
}

export function updateAchievementProgress(userId: string, achievementId: string, progress: number): void {
    db.run(`
        INSERT OR REPLACE INTO user_achievements (id, user_id, achievement_id, progress, unlocked, unlocked_at)
        VALUES (?, ?, ?, ?, 0, NULL)
    `, [uuidv4(), userId, achievementId, progress]);
    saveDatabase();
}

export function getUserByGoogleId(googleId: string): any {
    const stmt = db.prepare('SELECT * FROM users WHERE googleId = ?');
    stmt.bind([googleId]);
    if (stmt.step()) {
        const row = stmt.getAsObject();
        stmt.free();
        return row;
    }
    stmt.free();
    return null;
}

export function linkGoogleAccount(userId: string, googleId: string, email: string) {
    db.run('UPDATE users SET googleId = ?, email = ? WHERE id = ?', [googleId, email, userId]);
    saveDatabase();
}

// ============ CHALLENGES ============
export function createChallenge(data: {
    challengerId: string;
    challengedId: string;
    category?: string;
    questionCount?: number;
    questions: string[];
}): { id: string } {
    const id = uuidv4();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 1); // 24 hours to accept

    db.run(`
        INSERT INTO challenges (id, challenger_id, challenged_id, category, question_count, questions, status, expires_at)
        VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)
    `, [id, data.challengerId, data.challengedId, data.category || null,
        data.questionCount || 10, JSON.stringify(data.questions), expiresAt.toISOString()]);

    // Notify challenged user
    createNotification(data.challengedId, 'challenge', 'New Challenge!', 'You have been challenged to a quiz!', { challengeId: id });

    saveDatabase();
    return { id };
}

export function getReceivedChallenges(userId: string): any[] {
    const stmt = db.prepare(`
        SELECT c.*, u.username as challenger_name
        FROM challenges c
        JOIN users u ON c.challenger_id = u.id
        WHERE c.challenged_id = ? AND c.status = 'pending'
        ORDER BY c.created_at DESC
    `);
    stmt.bind([userId]);
    const results: any[] = [];
    while (stmt.step()) {
        results.push(stmt.getAsObject());
    }
    stmt.free();
    return results;
}

export function getSentChallenges(userId: string): any[] {
    const stmt = db.prepare(`
        SELECT c.*, u.username as challenged_name
        FROM challenges c
        JOIN users u ON c.challenged_id = u.id
        WHERE c.challenger_id = ?
        ORDER BY c.created_at DESC
    `);
    stmt.bind([userId]);
    const results: any[] = [];
    while (stmt.step()) {
        results.push(stmt.getAsObject());
    }
    stmt.free();
    return results;
}

export function acceptChallenge(challengeId: string, userId: string): boolean {
    db.run(`UPDATE challenges SET status = 'accepted' WHERE id = ? AND challenged_id = ?`, [challengeId, userId]);
    saveDatabase();
    return db.getRowsModified() > 0;
}

export function submitChallengeResult(data: {
    challengeId: string;
    userId: string;
    score: number;
    timeMs: number;
    correctAnswers: number;
}): { winnerId?: string; completed: boolean } {
    db.run(`
        INSERT OR REPLACE INTO challenge_results (id, challenge_id, user_id, score, time_ms, correct_answers)
        VALUES (?, ?, ?, ?, ?, ?)
    `, [uuidv4(), data.challengeId, data.userId, data.score, data.timeMs, data.correctAnswers]);

    // Check if both players have submitted
    const stmt = db.prepare(`SELECT COUNT(*) as count FROM challenge_results WHERE challenge_id = ?`);
    stmt.bind([data.challengeId]);
    stmt.step();
    const count = (stmt.getAsObject() as any).count;
    stmt.free();

    if (count >= 2) {
        // Determine winner
        const resultsStmt = db.prepare(`
            SELECT user_id, score, time_ms FROM challenge_results 
            WHERE challenge_id = ? ORDER BY score DESC, time_ms ASC
        `);
        resultsStmt.bind([data.challengeId]);
        resultsStmt.step();
        const winner = resultsStmt.getAsObject();
        resultsStmt.free();

        db.run(`UPDATE challenges SET status = 'completed', completed_at = ? WHERE id = ?`,
            [new Date().toISOString(), data.challengeId]);
        saveDatabase();

        return { winnerId: winner.user_id as string, completed: true };
    }

    saveDatabase();
    return { completed: false };
}

// ============ TOURNAMENTS ============
export function getActiveTournaments(): any[] {
    const now = new Date().toISOString();
    const stmt = db.prepare(`
        SELECT t.*, 
            (SELECT COUNT(*) FROM tournament_entries WHERE tournament_id = t.id) as participants
        FROM tournaments t
        WHERE t.status = 'active' OR (t.status = 'upcoming' AND t.start_date <= ?)
        ORDER BY t.start_date
    `);
    stmt.bind([now]);
    const results: any[] = [];
    while (stmt.step()) {
        results.push(stmt.getAsObject());
    }
    stmt.free();
    return results;
}

export function joinTournament(tournamentId: string, userId: string): boolean {
    const user = getUser(userId);
    const stmt = db.prepare('SELECT * FROM tournaments WHERE id = ?');
    stmt.bind([tournamentId]);
    if (!stmt.step()) {
        stmt.free();
        return false;
    }
    const tournament = stmt.getAsObject();
    stmt.free();

    // Check entry fee
    if ((tournament.entry_fee_coins as number) > 0) {
        if ((user.coins || 0) < (tournament.entry_fee_coins as number)) {
            return false;
        }
        db.run('UPDATE users SET coins = coins - ? WHERE id = ?', [tournament.entry_fee_coins, userId]);
    }

    db.run(`
        INSERT OR IGNORE INTO tournament_entries (id, tournament_id, user_id)
        VALUES (?, ?, ?)
    `, [uuidv4(), tournamentId, userId]);

    saveDatabase();
    return true;
}

export function submitTournamentScore(tournamentId: string, userId: string, score: number, timeMs: number): void {
    db.run(`
        UPDATE tournament_entries SET score = ?, time_ms = ?, submitted_at = ?
        WHERE tournament_id = ? AND user_id = ?
    `, [score, timeMs, new Date().toISOString(), tournamentId, userId]);
    saveDatabase();
}

export function getTournamentLeaderboard(tournamentId: string): any[] {
    const stmt = db.prepare(`
        SELECT te.*, u.username, u.avatar_id
        FROM tournament_entries te
        JOIN users u ON te.user_id = u.id
        WHERE te.tournament_id = ?
        ORDER BY te.score DESC, te.time_ms ASC
    `);
    stmt.bind([tournamentId]);
    const results: any[] = [];
    let rank = 1;
    while (stmt.step()) {
        results.push({ ...stmt.getAsObject(), rank: rank++ });
    }
    stmt.free();
    return results;
}

// ============ POWER-UPS ============
export function getPowerups(): any[] {
    const stmt = db.prepare('SELECT * FROM powerups WHERE is_active = 1');
    const results: any[] = [];
    while (stmt.step()) {
        results.push(stmt.getAsObject());
    }
    stmt.free();
    return results;
}

export function getUserPowerups(userId: string): any[] {
    const stmt = db.prepare(`
        SELECT p.*, up.quantity
        FROM powerups p
        LEFT JOIN user_powerups up ON p.id = up.powerup_id AND up.user_id = ?
        WHERE p.is_active = 1
    `);
    stmt.bind([userId]);
    const results: any[] = [];
    while (stmt.step()) {
        results.push(stmt.getAsObject());
    }
    stmt.free();
    return results;
}

export function purchasePowerup(userId: string, powerupId: string): boolean {
    const user = getUser(userId);
    const stmt = db.prepare('SELECT * FROM powerups WHERE id = ?');
    stmt.bind([powerupId]);
    if (!stmt.step()) {
        stmt.free();
        return false;
    }
    const powerup = stmt.getAsObject();
    stmt.free();

    const priceCoins = powerup.price_coins as number || 0;
    const priceGems = powerup.price_gems as number || 0;

    if ((user.coins || 0) < priceCoins || (user.gems || 0) < priceGems) {
        return false;
    }

    db.run('UPDATE users SET coins = coins - ?, gems = gems - ? WHERE id = ?', [priceCoins, priceGems, userId]);

    db.run(`
        INSERT INTO user_powerups (id, user_id, powerup_id, quantity)
        VALUES (?, ?, ?, 1)
        ON CONFLICT(user_id, powerup_id) DO UPDATE SET quantity = quantity + 1
    `, [uuidv4(), userId, powerupId]);

    saveDatabase();
    return true;
}

export function usePowerup(userId: string, powerupId: string): boolean {
    const stmt = db.prepare('SELECT quantity FROM user_powerups WHERE user_id = ? AND powerup_id = ?');
    stmt.bind([userId, powerupId]);
    if (!stmt.step()) {
        stmt.free();
        return false;
    }
    const row = stmt.getAsObject();
    stmt.free();

    if ((row.quantity as number) <= 0) return false;

    db.run('UPDATE user_powerups SET quantity = quantity - 1 WHERE user_id = ? AND powerup_id = ?', [userId, powerupId]);
    saveDatabase();
    return true;
}

// ============ FRIENDS ============
export function getFriends(userId: string): any[] {
    const stmt = db.prepare(`
        SELECT u.id, u.username, u.avatar_id, u.level, f.status, f.created_at
        FROM friends f
        JOIN users u ON (f.friend_id = u.id AND f.user_id = ?) OR (f.user_id = u.id AND f.friend_id = ?)
        WHERE f.status = 'accepted' AND u.id != ?
    `);
    stmt.bind([userId, userId, userId]);
    const results: any[] = [];
    while (stmt.step()) {
        results.push(stmt.getAsObject());
    }
    stmt.free();
    return results;
}

export function getPendingFriendRequests(userId: string): any[] {
    const stmt = db.prepare(`
        SELECT u.id, u.username, u.avatar_id, u.level, f.id as request_id, f.created_at
        FROM friends f
        JOIN users u ON f.user_id = u.id
        WHERE f.friend_id = ? AND f.status = 'pending'
    `);
    stmt.bind([userId]);
    const results: any[] = [];
    while (stmt.step()) {
        results.push(stmt.getAsObject());
    }
    stmt.free();
    return results;
}

export function sendFriendRequest(userId: string, friendId: string): { success: boolean; message: string } {
    if (userId === friendId) {
        return { success: false, message: "Can't add yourself" };
    }

    // Check if already friends or pending
    const stmt = db.prepare(`
        SELECT * FROM friends 
        WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)
    `);
    stmt.bind([userId, friendId, friendId, userId]);
    if (stmt.step()) {
        stmt.free();
        return { success: false, message: 'Friend request already exists' };
    }
    stmt.free();

    db.run(`INSERT INTO friends (id, user_id, friend_id, status) VALUES (?, ?, ?, 'pending')`,
        [uuidv4(), userId, friendId]);

    createNotification(friendId, 'friend_request', 'Friend Request', 'You have a new friend request!', { fromUserId: userId });

    saveDatabase();
    return { success: true, message: 'Friend request sent' };
}

export function acceptFriendRequest(requestId: string, userId: string): boolean {
    db.run(`UPDATE friends SET status = 'accepted', accepted_at = ? WHERE id = ? AND friend_id = ?`,
        [new Date().toISOString(), requestId, userId]);
    saveDatabase();
    return db.getRowsModified() > 0;
}

export function removeFriend(userId: string, friendId: string): boolean {
    db.run(`DELETE FROM friends WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)`,
        [userId, friendId, friendId, userId]);
    saveDatabase();
    return db.getRowsModified() > 0;
}

// ============ MISSIONS ============
export function getDailyMissions(date: string): any[] {
    const stmt = db.prepare('SELECT missions FROM daily_missions WHERE date = ?');
    stmt.bind([date]);
    if (stmt.step()) {
        const row = stmt.getAsObject();
        stmt.free();
        return JSON.parse(row.missions as string);
    }
    stmt.free();

    // Generate new missions for today
    const missions = generateDailyMissions();
    db.run(`INSERT INTO daily_missions (id, date, missions) VALUES (?, ?, ?)`,
        [uuidv4(), date, JSON.stringify(missions)]);
    saveDatabase();
    return missions;
}

function generateDailyMissions(): any[] {
    const missionTemplates = [
        { id: 'play_games', name_en: 'Play Games', name_ar: 'العب ألعاب', type: 'games_played', target: 3, reward_coins: 100 },
        { id: 'correct_answers', name_en: 'Answer Correctly', name_ar: 'أجب بشكل صحيح', type: 'correct_answers', target: 20, reward_coins: 150 },
        { id: 'perfect_game', name_en: 'Perfect Game', name_ar: 'لعبة مثالية', type: 'perfect_game', target: 1, reward_coins: 200, reward_gems: 5 },
        { id: 'play_category', name_en: 'Geography Expert', name_ar: 'خبير الجغرافيا', type: 'category_games', category: 'geography', target: 2, reward_coins: 100 },
        { id: 'fast_answers', name_en: 'Quick Thinker', name_ar: 'مفكر سريع', type: 'fast_answers', target: 5, reward_coins: 150 },
    ];

    // Randomly select 3-4 missions
    const shuffled = missionTemplates.sort(() => Math.random() - 0.5);
    return shuffled.slice(0, Math.floor(Math.random() * 2) + 3);
}

export function getUserMissions(userId: string, date: string): any[] {
    const dailyMissions = getDailyMissions(date);

    const stmt = db.prepare(`
        SELECT * FROM user_missions WHERE user_id = ? AND mission_date = ?
    `);
    stmt.bind([userId, date]);

    const userProgress: Record<string, any> = {};
    while (stmt.step()) {
        const row = stmt.getAsObject();
        userProgress[row.mission_id as string] = row;
    }
    stmt.free();

    return dailyMissions.map(mission => ({
        ...mission,
        progress: userProgress[mission.id]?.progress || 0,
        completed: userProgress[mission.id]?.completed || 0,
        claimed: userProgress[mission.id]?.claimed || 0,
    }));
}

export function updateMissionProgress(userId: string, missionId: string, date: string, progress: number, target: number): void {
    db.run(`
        INSERT INTO user_missions (id, user_id, mission_id, mission_date, progress, target, completed)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id, mission_id, mission_date) DO UPDATE SET progress = ?, completed = ?
    `, [uuidv4(), userId, missionId, date, progress, target, progress >= target ? 1 : 0,
        progress, progress >= target ? 1 : 0]);
    saveDatabase();
}

export function claimMissionReward(userId: string, missionId: string, date: string): { coins: number; gems: number } {
    const missions = getDailyMissions(date);
    const mission = missions.find((m: any) => m.id === missionId);
    if (!mission) return { coins: 0, gems: 0 };

    const stmt = db.prepare('SELECT * FROM user_missions WHERE user_id = ? AND mission_id = ? AND mission_date = ?');
    stmt.bind([userId, missionId, date]);
    if (!stmt.step()) {
        stmt.free();
        return { coins: 0, gems: 0 };
    }
    const userMission = stmt.getAsObject();
    stmt.free();

    if (!userMission.completed || userMission.claimed) {
        return { coins: 0, gems: 0 };
    }

    db.run('UPDATE user_missions SET claimed = 1 WHERE user_id = ? AND mission_id = ? AND mission_date = ?',
        [userId, missionId, date]);

    const coins = mission.reward_coins || 0;
    const gems = mission.reward_gems || 0;

    if (coins > 0) addCoins(userId, coins);
    if (gems > 0) addGems(userId, gems);

    saveDatabase();
    return { coins, gems };
}

// ============ NOTIFICATIONS ============
export function createNotification(userId: string, type: string, title: string, message: string, data?: any): void {
    db.run(`
        INSERT INTO notifications (id, user_id, type, title, message, data)
        VALUES (?, ?, ?, ?, ?, ?)
    `, [uuidv4(), userId, type, title, message, data ? JSON.stringify(data) : null]);
    saveDatabase();
}

export function getNotifications(userId: string, unreadOnly: boolean = false): any[] {
    let query = 'SELECT * FROM notifications WHERE user_id = ?';
    if (unreadOnly) query += ' AND read = 0';
    query += ' ORDER BY created_at DESC LIMIT 50';

    const stmt = db.prepare(query);
    stmt.bind([userId]);
    const results: any[] = [];
    while (stmt.step()) {
        results.push(stmt.getAsObject());
    }
    stmt.free();
    return results;
}

export function markNotificationRead(notificationId: string): void {
    db.run('UPDATE notifications SET read = 1 WHERE id = ?', [notificationId]);
    saveDatabase();
}

export function markAllNotificationsRead(userId: string): void {
    db.run('UPDATE notifications SET read = 1 WHERE user_id = ?', [userId]);
    saveDatabase();
}

// ============ SHARE LINKS ============
export function createShareLink(userId: string, type: string, data: any): string {
    const id = generateShortId(8);
    db.run(`INSERT INTO share_links (id, user_id, type, data) VALUES (?, ?, ?, ?)`,
        [id, userId, type, JSON.stringify(data)]);
    saveDatabase();
    return id;
}

export function getShareLink(id: string): any {
    const stmt = db.prepare('SELECT * FROM share_links WHERE id = ?');
    stmt.bind([id]);
    if (stmt.step()) {
        const row = stmt.getAsObject();
        stmt.free();
        // Increment click count
        db.run('UPDATE share_links SET clicks = clicks + 1 WHERE id = ?', [id]);
        saveDatabase();
        return row;
    }
    stmt.free();
    return null;
}

function generateShortId(length: number): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

// ============ ANALYTICS ============
export function trackEvent(userId: string | null, eventType: string, eventCategory: string, eventData?: any): void {
    db.run(`
        INSERT INTO analytics (id, user_id, event_type, event_category, event_data)
        VALUES (?, ?, ?, ?, ?)
    `, [uuidv4(), userId, eventType, eventCategory, eventData ? JSON.stringify(eventData) : null]);
    saveDatabase();
}

// ============ LEADERBOARDS ============
export function updateLeaderboard(userId: string, category: string | null, period: string, score: number, timeMs?: number): void {
    const today = new Date();
    let periodStart: string;
    let periodEnd: string;

    switch (period) {
        case 'daily':
            periodStart = today.toISOString().split('T')[0];
            periodEnd = periodStart;
            break;
        case 'weekly':
            const startOfWeek = new Date(today);
            startOfWeek.setDate(today.getDate() - today.getDay());
            periodStart = startOfWeek.toISOString().split('T')[0];
            const endOfWeek = new Date(startOfWeek);
            endOfWeek.setDate(startOfWeek.getDate() + 6);
            periodEnd = endOfWeek.toISOString().split('T')[0];
            break;
        case 'monthly':
            periodStart = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-01`;
            const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
            periodEnd = lastDay.toISOString().split('T')[0];
            break;
        case 'all_time':
            periodStart = '2000-01-01';
            periodEnd = '2099-12-31';
            break;
        default:
            return;
    }

    db.run(`
        INSERT INTO leaderboards (id, user_id, category, period, score, time_ms, period_start, period_end)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id, category, period, period_start) DO UPDATE SET 
            score = MAX(score, ?),
            time_ms = CASE WHEN ? > score THEN ? ELSE time_ms END,
            updated_at = datetime('now')
    `, [uuidv4(), userId, category, period, score, timeMs || null, periodStart, periodEnd,
        score, score, timeMs || null]);
    saveDatabase();
}

export function getLeaderboardRankings(category: string | null, period: string, limit: number = 100): any[] {
    const today = new Date();
    let periodStart: string;

    switch (period) {
        case 'daily':
            periodStart = today.toISOString().split('T')[0];
            break;
        case 'weekly':
            const startOfWeek = new Date(today);
            startOfWeek.setDate(today.getDate() - today.getDay());
            periodStart = startOfWeek.toISOString().split('T')[0];
            break;
        case 'monthly':
            periodStart = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-01`;
            break;
        case 'all_time':
            periodStart = '2000-01-01';
            break;
        default:
            return [];
    }

    let query = `
        SELECT l.*, u.username, u.avatar_id, u.level
        FROM leaderboards l
        JOIN users u ON l.user_id = u.id
        WHERE l.period = ? AND l.period_start = ?
    `;
    const params: any[] = [period, periodStart];

    if (category) {
        query += ' AND l.category = ?';
        params.push(category);
    }

    query += ' ORDER BY l.score DESC, l.time_ms ASC LIMIT ?';
    params.push(limit);

    const stmt = db.prepare(query);
    stmt.bind(params);

    const results: any[] = [];
    let rank = 1;
    while (stmt.step()) {
        results.push({ ...stmt.getAsObject(), rank: rank++ });
    }
    stmt.free();
    return results;
}

export function updatePushToken(userId: string, token: string): void {
    db.run('UPDATE users SET push_token = ? WHERE id = ?', [token, userId]);
    saveDatabase();
}

export function getAllPushTokens(): string[] {
    const stmt = db.prepare('SELECT push_token FROM users WHERE push_token IS NOT NULL');
    const tokens: string[] = [];
    while (stmt.step()) {
        const row = stmt.getAsObject();
        if (row.push_token) {
            tokens.push(row.push_token as string);
        }
    }
    stmt.free();
    return tokens;
}

export function setDailyChallenge(date: string, questionIds: string[]): void {
    db.run(
        `INSERT OR REPLACE INTO daily_challenges (date, question_ids) VALUES (?, ?)`,
        [date, JSON.stringify(questionIds)]
    );
    saveDatabase();
}

export function getDailyChallenge(date: string): { questionIds: string[] } | null {
    const stmt = db.prepare('SELECT question_ids FROM daily_challenges WHERE date = ?');
    stmt.bind([date]);
    if (stmt.step()) {
        const row = stmt.getAsObject();
        stmt.free();
        return { questionIds: JSON.parse(row.question_ids as string) };
    }
    stmt.free();
    return null;
}

export function submitScore(userId: string, date: string, score: number, timeTaken?: number): void {
    const id = uuidv4();
    db.run(
        `INSERT OR REPLACE INTO daily_scores (id, user_id, date, score, time_taken) VALUES (?, ?, ?, ?, ?)`,
        [id, userId, date, score, timeTaken || null]
    );
    saveDatabase();
}

export function hasSubmittedToday(userId: string, date: string): boolean {
    const stmt = db.prepare('SELECT 1 FROM daily_scores WHERE user_id = ? AND date = ?');
    stmt.bind([userId, date]);
    const exists = stmt.step();
    stmt.free();
    return exists;
}

export function getLeaderboard(date: string, limit: number = 100): any[] {
    const stmt = db.prepare(`
        SELECT 
            ds.user_id,
            u.username,
            u.avatar_id,
            ds.score,
            ds.time_taken,
            ds.created_at
        FROM daily_scores ds
        LEFT JOIN users u ON ds.user_id = u.id
        WHERE ds.date = ?
        ORDER BY ds.score DESC, ds.time_taken ASC
        LIMIT ?
    `);
    stmt.bind([date, limit]);

    const results: any[] = [];
    let rank = 1;
    while (stmt.step()) {
        const row = stmt.getAsObject();
        results.push({ ...row, rank: rank++ });
    }
    stmt.free();
    return results;
}

export function getUserScore(userId: string, date: string): any | null {
    const stmt = db.prepare(`
        SELECT score, time_taken, created_at 
        FROM daily_scores 
        WHERE user_id = ? AND date = ?
    `);
    stmt.bind([userId, date]);
    if (stmt.step()) {
        const row = stmt.getAsObject();
        stmt.free();
        return row;
    }
    stmt.free();
    return null;
}

// ============ SHOP & AVATARS ============
export function purchaseAvatar(userId: string, avatarId: string, price: number): { success: boolean; message?: string; remainingCoins?: number } {
    const user = getUser(userId);
    if (!user) return { success: false, message: 'User not found' };

    // Check if already owned
    const checkStmt = db.prepare('SELECT 1 FROM user_avatars WHERE user_id = ? AND avatar_id = ?');
    checkStmt.bind([userId, avatarId]);
    if (checkStmt.step()) {
        checkStmt.free();
        return { success: false, message: 'Avatar already owned' };
    }
    checkStmt.free();

    // Check balance
    if ((user.coins || 0) < price) {
        return { success: false, message: 'Insufficient coins' };
    }

    // Deduct coins
    db.run('UPDATE users SET coins = coins - ? WHERE id = ?', [price, userId]);

    // Add avatar
    db.run(`
        INSERT INTO user_avatars (id, user_id, avatar_id)
        VALUES (?, ?, ?)
    `, [uuidv4(), userId, avatarId]);

    // Update current avatar too? optionally not, let frontend decide
    // But we persist the purchase
    saveDatabase();

    const updatedUser = getUser(userId);
    return { success: true, remainingCoins: updatedUser.coins };
}

export function getOwnedAvatars(userId: string): string[] {
    const stmt = db.prepare('SELECT avatar_id FROM user_avatars WHERE user_id = ?');
    stmt.bind([userId]);
    const avatars: string[] = ['default']; // Always include default
    while (stmt.step()) {
        const row = stmt.getAsObject();
        avatars.push(row.avatar_id as string);
    }
    stmt.free();

    // Also include currently equipped just in case (legacy support)
    const user = getUser(userId);
    if (user && user.avatar_id && !avatars.includes(user.avatar_id)) {
        avatars.push(user.avatar_id);
    }

    // De-duplicate
    return [...new Set(avatars)];
}

export { db };
