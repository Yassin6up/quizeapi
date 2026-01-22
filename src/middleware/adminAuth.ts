import { Request, Response, NextFunction } from 'express';

export function adminAuth(req: Request, res: Response, next: NextFunction): void {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        res.status(401).json({ error: 'Authorization header required' });
        return;
    }

    const [type, password] = authHeader.split(' ');

    if (type !== 'Bearer' || password !== process.env.ADMIN_PASSWORD) {
        res.status(403).json({ error: 'Invalid admin credentials' });
        return;
    }

    next();
}
