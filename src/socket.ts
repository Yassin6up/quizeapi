import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';

interface Player {
    socketId: string;
    userId: string;
    username: string;
    avatar: string;
    level: number;
    streak: number;
    country: string;
    categories: string[];
}

// Simple in-memory queue for matchmaking
const waitingQueue: Player[] = [];

// Active matches to track state if needed
const activeMatches = new Map<string, { p1: Player, p2: Player }>();

export function initSocket(httpServer: HttpServer) {
    const io = new Server(httpServer, {
        cors: {
            origin: "*", // Allow all for now, lock down in prod
            methods: ["GET", "POST"]
        }
    });

    console.log('🔌 Socket.io initialized');

    io.on('connection', (socket: Socket) => {
        console.log(`User connected: ${socket.id}`);

        // --- MATCHMAKING ---
        socket.on('match:search', (data: Omit<Player, 'socketId'>) => {
            console.log(`Player searching: ${data.username} (${data.categories.join(', ')})`);

            // Remove if already in queue to prevent duplicates
            const existingIndex = waitingQueue.findIndex(p => p.userId === data.userId);
            if (existingIndex !== -1) waitingQueue.splice(existingIndex, 1);

            const player: Player = { ...data, socketId: socket.id };
            waitingQueue.push(player);

            // Try to find a match
            // Simple logic: pop the first available opponent that isn't me
            // In a real app, match by level/skill
            if (waitingQueue.length >= 2) {
                // Find opponent
                // For now, just take the first two, assuming current player is at the end or we just match top 2
                // We need to match 'player' with someone else

                // Let's filter out the current player from finding themselves (already handled by unique socket, but safety first)
                // Actually, simple FIFO:
                const index = waitingQueue.findIndex(p => p.socketId === socket.id);
                // We need another player
                const opponentIndex = waitingQueue.findIndex(p => p.socketId !== socket.id);

                if (opponentIndex !== -1) {
                    // Match found!
                    const p1 = waitingQueue[index];
                    const p2 = waitingQueue[opponentIndex];

                    // Remove both from queue
                    // Remove higher index first to not mess up lower index
                    const maxIdx = Math.max(index, opponentIndex);
                    const minIdx = Math.min(index, opponentIndex);
                    waitingQueue.splice(maxIdx, 1);
                    waitingQueue.splice(minIdx, 1);

                    // Create Match ID
                    const matchId = `match_${p1.userId}_${p2.userId}_${Date.now()}`;

                    // Combine categories (max 4, 2 each)
                    // If they picked duplicates, that's fine, we just use unique set
                    const combinedCategories = Array.from(new Set([...p1.categories, ...p2.categories]));

                    console.log(`Match found! ${p1.username} vs ${p2.username} on [${combinedCategories.join(', ')}]`);

                    // Notify P1
                    io.to(p1.socketId).emit('match:found', {
                        matchId,
                        opponent: {
                            id: p2.userId,
                            username: p2.username,
                            avatar: p2.avatar,
                            level: p2.level,
                            streak: p2.streak,
                            country: p2.country
                        },
                        categories: combinedCategories,
                        questionCount: 10 // Fixed for now as per requirement 10/20, default 10
                    });

                    // Notify P2
                    io.to(p2.socketId).emit('match:found', {
                        matchId,
                        opponent: {
                            id: p1.userId,
                            username: p1.username,
                            avatar: p1.avatar,
                            level: p1.level,
                            streak: p1.streak,
                            country: p1.country
                        },
                        categories: combinedCategories,
                        questionCount: 10
                    });

                    // Store match if we want to track progress later
                    activeMatches.set(matchId, { p1, p2 });
                }
            }
        });

        socket.on('match:cancel', () => {
            const index = waitingQueue.findIndex(p => p.socketId === socket.id);
            if (index !== -1) {
                waitingQueue.splice(index, 1);
                console.log(`Player cancelled search: ${socket.id}`);
            }
        });

        // --- GAME PLAY ---
        socket.on('game:progress', (data) => {
            // Relay progress to opponent (e.g. "Opponent answered Q3")
            // data: { matchId, questionIndex, score }
            const match = activeMatches.get(data.matchId);
            if (!match) return;

            const opponentSocketId = match.p1.socketId === socket.id ? match.p2.socketId : match.p1.socketId;
            io.to(opponentSocketId).emit('opponent:progress', {
                questionIndex: data.questionIndex,
                curentScore: data.score
            });
        });

        socket.on('game:finish', (data) => {
            // data: { matchId, score, time }
            const match = activeMatches.get(data.matchId);
            if (!match) return;

            const opponentSocketId = match.p1.socketId === socket.id ? match.p2.socketId : match.p1.socketId;
            io.to(opponentSocketId).emit('opponent:finish', {
                score: data.score,
                time: data.time
            });
        });

        socket.on('disconnect', () => {
            console.log(`User disconnected: ${socket.id}`);
            // Remove from waiting queue
            const index = waitingQueue.findIndex(p => p.socketId === socket.id);
            if (index !== -1) waitingQueue.splice(index, 1);
        });
    });

    return io;
}
