import 'dotenv/config';

const configuredJwtSecret = process.env.JWT_SECRET;

if (!configuredJwtSecret?.trim()) {
    throw new Error('JWT_SECRET is required');
}

export const jwtSecret = configuredJwtSecret;
export const jwtExpiry = process.env.JWT_EXPIRES_IN || '7d';
