-- Users table for anonymous authentication
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT,
    email TEXT,
    googleId TEXT UNIQUE,
    language TEXT DEFAULT 'en',
    expoPushToken TEXT,
    createdAt TEXT DEFAULT (datetime('now'))
);

-- Daily challenges table
CREATE TABLE IF NOT EXISTS daily_challenges (
    date TEXT PRIMARY KEY,
    payloadJson TEXT NOT NULL,
    createdAt TEXT DEFAULT (datetime('now'))
);

-- Daily scores table
CREATE TABLE IF NOT EXISTS daily_scores (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    userId TEXT NOT NULL,
    score INTEGER NOT NULL,
    timeMs INTEGER NOT NULL,
    createdAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (userId) REFERENCES users(id),
    FOREIGN KEY (date) REFERENCES daily_challenges(date)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_daily_scores_date ON daily_scores(date);
CREATE INDEX IF NOT EXISTS idx_daily_scores_userId ON daily_scores(userId);
CREATE INDEX IF NOT EXISTS idx_daily_scores_score ON daily_scores(date, score DESC, timeMs ASC);
