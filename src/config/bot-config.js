import dotenv from 'dotenv';
dotenv.config();

export const BOT_CONFIG = {
  token: process.env.DISCORD_BOT_TOKEN || '',
  clientId: process.env.DISCORD_CLIENT_ID || '',
  webhookPort: parseInt(process.env.WEBHOOK_PORT || '3000', 10),

  mintstars: {
    apiBaseUrl: (process.env.MINTSTARS_API_BASE_URL || 'https://mintstars.com/api').replace(/\/$/, ''),
    apiKey: process.env.MINTSTARS_API_KEY || '',
    webhookSecret: process.env.MINTSTARS_WEBHOOK_SECRET || '',
    tipLinkBaseUrl: (process.env.MINTSTARS_TIP_BASE_URL || 'https://mintstars.com/tip').replace(/\/$/, ''),
    tipLinkSigningKey: process.env.MINTSTARS_TIP_SIGNING_KEY || process.env.MINTSTARS_WEBHOOK_SECRET || '',
    tipLinkTtlSeconds: parseInt(process.env.MINTSTARS_TIP_LINK_TTL || '3600', 10),
  },
};
