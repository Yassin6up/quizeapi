import { Expo, ExpoPushMessage, ExpoPushTicket } from 'expo-server-sdk';
import { getAllPushTokens } from '../database/db.js';

const expo = new Expo();

export interface PushNotification {
    title: string;
    body: string;
    data?: Record<string, any>;
}

export async function sendPushToAll(notification: PushNotification): Promise<{
    success: number;
    failed: number;
}> {
    const tokens = getAllPushTokens();

    if (tokens.length === 0) {
        return { success: 0, failed: 0 };
    }

    const messages: ExpoPushMessage[] = [];

    for (const token of tokens) {
        if (!Expo.isExpoPushToken(token)) {
            console.warn(`Invalid Expo push token: ${token}`);
            continue;
        }

        messages.push({
            to: token,
            sound: 'default',
            title: notification.title,
            body: notification.body,
            data: notification.data || {},
        });
    }

    // Batch send
    const chunks = expo.chunkPushNotifications(messages);
    let success = 0;
    let failed = 0;

    for (const chunk of chunks) {
        try {
            const ticketChunk = await expo.sendPushNotificationsAsync(chunk);

            for (const ticket of ticketChunk) {
                if (ticket.status === 'ok') {
                    success++;
                } else {
                    failed++;
                    console.error('Push notification error:', ticket.message);
                }
            }
        } catch (error) {
            console.error('Error sending push notification chunk:', error);
            failed += chunk.length;
        }
    }

    return { success, failed };
}

export async function sendPushToToken(
    token: string,
    notification: PushNotification
): Promise<boolean> {
    if (!Expo.isExpoPushToken(token)) {
        console.warn(`Invalid Expo push token: ${token}`);
        return false;
    }

    try {
        const [ticket] = await expo.sendPushNotificationsAsync([{
            to: token,
            sound: 'default',
            title: notification.title,
            body: notification.body,
            data: notification.data || {},
        }]);

        return ticket.status === 'ok';
    } catch (error) {
        console.error('Error sending push notification:', error);
        return false;
    }
}

// Schedule daily reminder (to be called by a cron job or external scheduler)
export async function sendDailyReminder(): Promise<void> {
    await sendPushToAll({
        title: '🎯 Daily Challenge Ready!',
        body: "Today's trivia challenge is waiting for you. Can you beat your high score?",
        data: { type: 'daily_challenge' },
    });
}
