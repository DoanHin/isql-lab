// Hàm serverless duy nhất trên Vercel: mọi yêu cầu /api/* được chuyển về đây (xem vercel.json).
import handler from '../server/index.js';
export default handler;
export const config = { maxDuration: 30 };
