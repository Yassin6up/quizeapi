-- 🚀 Viral Features Migration - Extends existing schema
-- SQLite migration for adding all viral game features

-- ============ EXTEND USERS TABLE ============
-- Add new columns to exiting users table
ALTER TABLE users ADD COLUMN avatar_id TEXT DEFAULT 'default';
ALTER TABLE users ADD COLUMN level INTEGER DEFAULT 1;
ALTER TABLE users ADD COLUMN total_xp INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN coins INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN gems INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN tickets INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN current_streak INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN best_streak INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN last_played_date TEXT;
ALTER TABLE users ADD COLUMN streak_shields INTEGER DEFAULT 1;
ALTER TABLE users ADD COLUMN is_premium INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN elo_rating INTEGER DEFAULT 1000;
ALTER TABLE users ADD COLUMN rank_tier TEXT DEFAULT 'bronze';

-- ============ USER STATS TABLE ============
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
    updated_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ============ ACHIEVEMENTS ============
CREATE TABLE IF NOT EXISTS achievements (
    id TEXT PRIMARY KEY,
    name_en TEXT NOT NULL,
    name_ar TEXT,
    description_en TEXT,
    description_ar TEXT,
    icon TEXT,
    rarity TEXT CHECK (rarity IN ('common', 'rare', 'epic', 'legendary')) DEFAULT 'common',
    category TEXT,
    points INTEGER DEFAULT 10,
    reward_coins INTEGER DEFAULT 0,
    reward_gems INTEGER DEFAULT 0,
    unlock_criteria_json TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS user_achievements (
    id TEXT PRIMARY KEY DEFAULT (hex(randomblob(16))),
    user_id TEXT NOT NULL,
    achievement_id TEXT NOT NULL,
    progress INTEGER DEFAULT 0,
    unlocked INTEGER DEFAULT 0,
    unlocked_at TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (achievement_id) REFERENCES achievements(id) ON DELETE CASCADE,
    UNIQUE(user_id, achievement_id)
);

CREATE INDEX IF NOT EXISTS idx_user_achievements_user ON user_achievements(user_id);
CREATE INDEX IF NOT EXISTS idx_user_achievements_unlocked ON user_achievements(user_id, unlocked);

-- ============ CHALLENGES ============
CREATE TABLE IF NOT EXISTS challenges (
    id TEXT PRIMARY KEY DEFAULT (hex(randomblob(16))),
    challenger_id TEXT NOT NULL,
    challenged_id TEXT NOT NULL,
    category TEXT,
    difficulty TEXT,
    question_count INTEGER DEFAULT 10,
    questions_json TEXT,
    status TEXT CHECK (status IN ('pending', 'accepted', 'completed', 'expired', 'declined')) DEFAULT 'pending',
    expires_at TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    completed_at TEXT,
    FOREIGN KEY (challenger_id) REFERENCES users(id),
    FOREIGN KEY (challenged_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS challenge_results (
    id TEXT PRIMARY KEY DEFAULT (hex(randomblob(16))),
    challenge_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    score INTEGER NOT NULL,
    time_ms INTEGER NOT NULL,
    correct_answers INTEGER,
    total_questions INTEGER,
    completed_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (challenge_id) REFERENCES challenges(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id),
    UNIQUE(challenge_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_challenges_challenger ON challenges(challenger_id);
CREATE INDEX IF NOT EXISTS idx_challenges_challenged ON challenges(challenged_id, status);

-- ============ TOURNAMENTS ============
CREATE TABLE IF NOT EXISTS tournaments (
    id TEXT PRIMARY KEY DEFAULT (hex(randomblob(16))),
    name TEXT NOT NULL,
    description TEXT,
    category TEXT,
    difficulty TEXT,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    entry_fee_coins INTEGER DEFAULT 0,
    entry_fee_tickets INTEGER DEFAULT 0,
    prize_pool_coins INTEGER DEFAULT 0,
    prize_pool_gems INTEGER DEFAULT 0,
    max_participants INTEGER,
    question_count INTEGER DEFAULT 20,
    status TEXT CHECK (status IN ('upcoming', 'active', 'completed')) DEFAULT 'upcoming',
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS tournament_entries (
    id TEXT PRIMARY KEY DEFAULT (hex(randomblob(16))),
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
);

CREATE INDEX IF NOT EXISTS idx_tournament_entries_tournament ON tournament_entries(tournament_id);
CREATE INDEX IF NOT EXISTS idx_tournament_entries_rank ON tournament_entries(tournament_id, rank);

-- ============ LEADERBOARDS ============
CREATE TABLE IF NOT EXISTS leaderboards (
    id TEXT PRIMARY KEY DEFAULT (hex(randomblob(16))),
    user_id TEXT NOT NULL,
    category TEXT,
    period TEXT CHECK (period IN ('daily', 'weekly', 'monthly', 'all_time')) NOT NULL,
    score INTEGER NOT NULL,
    time_ms INTEGER,
    rank INTEGER,
    period_start TEXT,
    period_end TEXT,
    updated_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id),
    UNIQUE(user_id, category, period, period_start)
);

CREATE INDEX IF NOT EXISTS idx_leaderboards_category_period ON leaderboards(category, period, rank);
CREATE INDEX IF NOT EXISTS idx_leaderboards_user ON leaderboards(user_id);

-- ============ POWER-UPS ============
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
);

CREATE TABLE IF NOT EXISTS user_powerups (
    id TEXT PRIMARY KEY DEFAULT (hex(randomblob(16))),
    user_id TEXT NOT NULL,
    powerup_id TEXT NOT NULL,
    quantity INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (powerup_id) REFERENCES powerups(id),
    UNIQUE(user_id, powerup_id)
);

CREATE INDEX IF NOT EXISTS idx_user_powerups_user ON user_powerups(user_id);

-- ============ FRIENDS ============
CREATE TABLE IF NOT EXISTS friends (
    id TEXT PRIMARY KEY DEFAULT (hex(randomblob(16))),
    user_id TEXT NOT NULL,
    friend_id TEXT NOT NULL,
    status TEXT CHECK (status IN ('pending', 'accepted', 'blocked')) DEFAULT 'pending',
    created_at TEXT DEFAULT (datetime('now')),
    accepted_at TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (friend_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE(user_id, friend_id)
);

CREATE INDEX IF NOT EXISTS idx_friends_user ON friends(user_id, status);
CREATE INDEX IF NOT EXISTS idx_friends_friend ON friends(friend_id, status);

-- ============ NOTIFICATIONS ============
CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY DEFAULT (hex(randomblob(16))),
    user_id TEXT NOT NULL,
    type TEXT NOT NULL,
    title TEXT,
    message TEXT,
    data_json TEXT,
    read INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    expires_at TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, read);
CREATE INDEX IF NOT EXISTS idx_notifications_created ON notifications(created_at DESC);

-- ============ DAILY MISSIONS ============
CREATE TABLE IF NOT EXISTS daily_missions (
    id TEXT PRIMARY KEY DEFAULT (hex(randomblob(16))),
    date TEXT UNIQUE NOT NULL,
    missions_json TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS user_missions (
    id TEXT PRIMARY KEY DEFAULT (hex(randomblob(16))),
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
);

CREATE INDEX IF NOT EXISTS idx_user_missions_user_date ON user_missions(user_id, mission_date);
CREATE INDEX IF NOT EXISTS idx_user_missions_completed ON user_missions(user_id, completed, claimed);

-- ============ SHARE LINKS ============
CREATE TABLE IF NOT EXISTS share_links (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    type TEXT NOT NULL,
    data_json TEXT,
    clicks INTEGER DEFAULT 0,
    conversions INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    expires_at TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_share_links_user ON share_links(user_id);
CREATE INDEX IF NOT EXISTS idx_share_links_type ON share_links(type);

-- ============ ANALYTICS ============
CREATE TABLE IF NOT EXISTS analytics (
    id TEXT PRIMARY KEY DEFAULT (hex(randomblob(16))),
    user_id TEXT,
    event_type TEXT NOT NULL,
    event_category TEXT,
    event_data_json TEXT,
    session_id TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_analytics_user ON analytics(user_id);
CREATE INDEX IF NOT EXISTS idx_analytics_event ON analytics(event_type);
CREATE INDEX IF NOT EXISTS idx_analytics_created ON analytics(created_at DESC);

-- ============ GAME RESULTS ============
CREATE TABLE IF NOT EXISTS game_results (
    id TEXT PRIMARY KEY DEFAULT (hex(randomblob(16))),
    user_id TEXT NOT NULL,
    mode TEXT NOT NULL,
    category TEXT,
    difficulty TEXT,
    score INTEGER NOT NULL,
    correct_answers INTEGER NOT NULL,
    total_questions INTEGER NOT NULL,
    time_ms INTEGER,
    powerups_used_json TEXT,
    xp_earned INTEGER DEFAULT 0,
    coins_earned INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_game_results_user ON game_results(user_id);
CREATE INDEX IF NOT EXISTS idx_game_results_mode ON game_results(mode, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_game_results_score ON game_results(score DESC);

-- ============ MULTIPLAYER MATCHES ============
CREATE TABLE IF NOT EXISTS multiplayer_matches (
    id TEXT PRIMARY KEY DEFAULT (hex(randomblob(16))),
    player1_id TEXT NOT NULL,
    player2_id TEXT,
    winner_id TEXT,
    category TEXT,
    player1_score INTEGER DEFAULT 0,
    player2_score INTEGER DEFAULT 0,
    player1_time_ms INTEGER,
    player2_time_ms INTEGER,
    status TEXT CHECK (status IN ('matchmaking', 'in_progress', 'completed', 'abandoned')) DEFAULT 'matchmaking',
    questions_json TEXT,
    started_at TEXT,
    completed_at TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (player1_id) REFERENCES users(id),
    FOREIGN KEY (player2_id) REFERENCES users(id),
    FOREIGN KEY (winner_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_multiplayer_matches_player1 ON multiplayer_matches(player1_id);
CREATE INDEX IF NOT EXISTS idx_multiplayer_matches_player2 ON multiplayer_matches(player2_id);
CREATE INDEX IF NOT EXISTS idx_multiplayer_matches_status ON multiplayer_matches(status);

-- ============ SESSIONS ============
CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY DEFAULT (hex(randomblob(16))),
    user_id TEXT,
    started_at TEXT DEFAULT (datetime('now')),
    ended_at TEXT,
    duration_seconds INTEGER,
    device_info_json TEXT,
    ip_address TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_started ON sessions(started_at DESC);
