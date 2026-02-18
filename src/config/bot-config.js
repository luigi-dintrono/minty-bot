// Load environment variables
import dotenv from 'dotenv';
dotenv.config();

export const BOT_CONFIG = {
  // Load from environment variables
  token: process.env.DISCORD_BOT_TOKEN || '',
  clientId: process.env.DISCORD_CLIENT_ID || '',
  webhookPort: parseInt(process.env.WEBHOOK_PORT || '3000', 10),
};
