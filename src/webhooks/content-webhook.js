import express from 'express';
import { announcementService } from '../services/announcement-service.js';
import { configService } from '../services/config-service.js';
import { BOT_CONFIG } from '../config/bot-config.js';

/**
 * Mock webhook endpoint for content post notifications
 * In production, Mintsars will call this endpoint when content is uploaded
 */
export function setupWebhookServer(client) {
  const app = express();
  app.use(express.json());

  // Webhook endpoint for content posts
  app.post('/webhooks/content', async (req, res) => {
    try {
      const { creatorId, contentType, contentUrl, timestamp } = req.body;

      // Validate request
      if (!creatorId || !contentType || !contentUrl) {
        return res.status(400).json({
          success: false,
          error: 'Missing required fields: creatorId, contentType, contentUrl',
        });
      }

      // Find guild by creator ID
      // In a real implementation, we'd have a mapping of creatorId -> guildId
      // For now, we'll search through all configured creators
      const guilds = client.guilds.cache;
      let targetGuildId = null;

      for (const [guildId] of guilds) {
        const config = configService.getCreatorConfig(guildId);
        if (config && config.mintsarsUserId === creatorId) {
          targetGuildId = guildId;
          break;
        }
      }

      if (!targetGuildId) {
        console.warn(`No guild found for creator ID: ${creatorId}`);
        return res.status(404).json({
          success: false,
          error: 'Creator not found in any configured guild',
        });
      }

      // Post announcement
      const messageId = await announcementService.postContentAnnouncement(
        client,
        targetGuildId,
        contentType,
        contentUrl
      );

      if (messageId) {
        res.json({
          success: true,
          messageId,
          guildId: targetGuildId,
        });
      } else {
        res.json({
          success: true,
          message: 'Announcement not posted (disabled or no channel configured)',
        });
      }
    } catch (error) {
      console.error('Error processing webhook:', error);
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  });

  // Health check endpoint
  app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: 'mintsars-webhook' });
  });

  // Start server
  const port = BOT_CONFIG.webhookPort;
  const server = app.listen(port, () => {
    console.log(`Webhook server running on port ${port}`);
    console.log(`Content webhook endpoint: http://localhost:${port}/webhooks/content`);
  }).on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.warn(`Port ${port} is already in use. Webhook server will not start.`);
      console.warn('You can still use the bot, but content webhooks will not work.');
      console.warn(`To fix: Stop the process using port ${port} or change WEBHOOK_PORT in .env`);
    } else {
      console.error('Error starting webhook server:', err);
    }
  });

  return app;
}
