export const jwtConfig = {
  accessTokenSecret: process.env.JWT_ACCESS_SECRET || 'your-access-secret-change-in-production',
  refreshTokenSecret: process.env.JWT_REFRESH_SECRET || 'your-refresh-secret-change-in-production',
  accessTokenExpire: process.env.JWT_ACCESS_EXPIRE || '15m',
  refreshTokenExpire: process.env.JWT_REFRESH_EXPIRE || '7d',
};

export interface JWTPayload {
  userId: string;
  email: string;
  role: string;
  type: 'access' | 'refresh';
}
