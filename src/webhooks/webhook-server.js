import express from 'express';
import { announcementService } from '../services/announcement-service.js';
import { tipService } from '../services/tip-service.js';
import { configService } from '../services/config-service.js';
import { verifyWebhookSignature } from '../utils/crypto.js';
import { BOT_CONFIG } from '../config/bot-config.js';

/**
 * Set up the Express server that receives webhook callbacks from MintStars.
 *
 * Endpoints:
 *   POST /webhooks/tip     – tip.received events
 *   POST /webhooks/content – media.published events
 *   GET  /health           – health check
 */
export function setupWebhookServer(client) {
  const app = express();

  // Raw body is needed for signature verification, so capture it before JSON parsing
  app.use(express.json({
    verify: (req, _res, buf) => { req.rawBody = buf.toString(); },
  }));

  // -------------------------------------------------------------------------
  // Middleware: verify webhook signature
  // -------------------------------------------------------------------------
  function requireSignature(req, res, next) {
    const signature = req.headers['x-mintstars-signature'] || req.headers['x-signature'];
    const globalSecret = BOT_CONFIG.mintstars.webhookSecret;

    if (!globalSecret && !signature) {
      // No secret configured and no signature sent – allow (dev mode)
      return next();
    }

    // Try guild-specific secret first (from the creatorId in the payload)
    const creatorId = req.body?.creatorId || req.body?.creator_id;
    let secret = globalSecret;
    if (creatorId) {
      const guildIds = configService.getGuildsByCreatorId(creatorId);
      for (const gid of guildIds) {
        const cfg = configService.getCreatorConfig(gid);
        if (cfg?.webhookSecret) {
          secret = cfg.webhookSecret;
          break;
        }
      }
    }

    if (signature && secret && !verifyWebhookSignature(req.rawBody, signature, secret)) {
      console.warn('Webhook signature verification failed');
      return res.status(401).json({ success: false, error: 'Invalid signature' });
    }

    next();
  }

  // -------------------------------------------------------------------------
  // POST /webhooks/tip – receive tip.received events from MintStars
  // -------------------------------------------------------------------------
  app.post('/webhooks/tip', requireSignature, async (req, res) => {
    try {
      const {
        creator_id, creatorId: creatorIdAlt,
        tipper_name, tipperName: tipperNameAlt,
        tipper_id, tipperId: tipperIdAlt,
        amount,
        transaction_id, transactionId: txIdAlt,
      } = req.body;

      const creatorId = creator_id || creatorIdAlt;
      const tipperName = tipper_name || tipperNameAlt || 'Anonymous';
      const tipperId = tipper_id || tipperIdAlt || '';
      const parsedAmount = parseFloat(amount);
      const transactionId = transaction_id || txIdAlt || '';

      if (!creatorId || !parsedAmount || isNaN(parsedAmount)) {
        return res.status(400).json({
          success: false,
          error: 'Missing required fields: creatorId, amount',
        });
      }

      const results = await tipService.recordTipAndAnnounce(client, {
        creatorId,
        tipperName,
        tipperId,
        amount: parsedAmount,
        transactionId,
      });

      if (results.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'No guilds linked to this creator',
        });
      }

      res.json({ success: true, results });
    } catch (error) {
      console.error('Error processing tip webhook:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // -------------------------------------------------------------------------
  // POST /webhooks/content – receive media.published events from MintStars
  // -------------------------------------------------------------------------
  app.post('/webhooks/content', requireSignature, async (req, res) => {
    try {
      const {
        creator_id, creatorId: creatorIdAlt,
        content_type, contentType: contentTypeAlt,
        content_url, contentUrl: contentUrlAlt,
        title, media_title,
      } = req.body;

      const creatorId = creator_id || creatorIdAlt;
      const contentType = content_type || contentTypeAlt;
      const contentUrl = content_url || contentUrlAlt;
      const mediaTitle = title || media_title || '';

      if (!creatorId || !contentType || !contentUrl) {
        return res.status(400).json({
          success: false,
          error: 'Missing required fields: creatorId, contentType, contentUrl',
        });
      }

      // Find all guilds linked to this creator
      const guildIds = configService.getGuildsByCreatorId(creatorId);

      if (guildIds.length === 0) {
        // Fall back to scanning cache (legacy behaviour)
        const guilds = client.guilds.cache;
        for (const [guildId] of guilds) {
          const config = configService.getCreatorConfig(guildId);
          if (config && (config.mintstarsCreatorId === creatorId || config.mintsarsUserId === creatorId)) {
            guildIds.push(guildId);
          }
        }
      }

      if (guildIds.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'Creator not found in any configured guild',
        });
      }

      const results = [];
      for (const guildId of guildIds) {
        try {
          const messageId = await announcementService.postContentAnnouncement(
            client, guildId, contentType, contentUrl, mediaTitle,
          );
          results.push({
            guildId,
            messageId,
            announced: !!messageId,
          });
        } catch (err) {
          console.error(`Error posting content announcement for guild ${guildId}:`, err);
          results.push({ guildId, announced: false, error: err.message });
        }
      }

      res.json({ success: true, results });
    } catch (error) {
      console.error('Error processing content webhook:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // -------------------------------------------------------------------------
  // GET /health
  // -------------------------------------------------------------------------
  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'mintstars-webhook',
      uptime: process.uptime(),
    });
  });

  // -------------------------------------------------------------------------
  // Start server
  // -------------------------------------------------------------------------
  const port = BOT_CONFIG.webhookPort;
  const server = app.listen(port, () => {
    console.log(`Webhook server running on port ${port}`);
    console.log(`  Tip webhook:     POST http://localhost:${port}/webhooks/tip`);
    console.log(`  Content webhook: POST http://localhost:${port}/webhooks/content`);
    console.log(`  Health check:    GET  http://localhost:${port}/health`);
  }).on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.warn(`Port ${port} is already in use. Webhook server will not start.`);
      console.warn('You can still use the bot, but webhooks will not work.');
      console.warn(`To fix: Stop the process using port ${port} or change WEBHOOK_PORT in .env`);
    } else {
      console.error('Error starting webhook server:', err);
    }
  });

  return app;
}
