import { mintstarsAPI } from './mintstars-api.js';
import { database } from './database.js';
import { configService } from './config-service.js';
import { announcementService } from './announcement-service.js';
import { validateAmount } from '../utils/validators.js';
import { generateSecureTipLink } from '../utils/crypto.js';
import { Tip } from '../models/tip.js';

/**
 * Tip service – handles both the tip-link generation flow
 * and the webhook-driven announcement flow.
 */
class TipService {
  /**
   * Generate a secure payment link for tipping.
   *
   * Preferred flow: generate a link → user opens link in browser → pays →
   * MintStars fires webhook → bot announces the tip.
   *
   * @returns {Promise<{paymentUrl: string, amount: number}>}
   */
  async generateTipLink(guildId, fanId, amount) {
    const validation = validateAmount(amount);
    if (!validation.valid) throw new Error(validation.error);

    const config = configService.getCreatorConfig(guildId);
    if (!config?.mintstarsCreatorId) {
      throw new Error('Creator not configured. Please run /setup account first.');
    }

    const creatorId = config.mintstarsCreatorId;

    // Try the MintStars API first; fall back to locally-signed link
    try {
      const result = await mintstarsAPI.createTipPaymentLink(creatorId, validation.amount, {
        discordUserId: fanId,
        guildId,
      });
      return { paymentUrl: result.paymentUrl, amount: validation.amount };
    } catch (apiErr) {
      console.warn('MintStars tip-link API unavailable, falling back to signed link:', apiErr.message);
    }

    // Fallback: locally-signed link using the creator's tip page
    const paymentUrl = generateSecureTipLink(creatorId, validation.amount, fanId);
    return { paymentUrl, amount: validation.amount };
  }

  /**
   * Record a completed tip (called when we receive the webhook from MintStars)
   * and post the announcement.
   */
  async recordTipAndAnnounce(client, { creatorId, tipperName, tipperId, amount, transactionId }) {
    const guildIds = configService.getGuildsByCreatorId(creatorId);
    if (guildIds.length === 0) {
      console.warn(`No guilds linked to creator ${creatorId} for tip announcement`);
      return [];
    }

    const results = [];

    for (const guildId of guildIds) {
      const config = configService.getCreatorConfig(guildId);
      if (!config) continue;

      // Persist tip record regardless of threshold
      const tip = new Tip({
        guildId,
        creatorId,
        fanId: tipperId || 'anonymous',
        amount,
        transactionId: transactionId || `wh_${Date.now()}`,
      });
      database.createTip(guildId, tip);

      // Respect minimum tip threshold for announcements
      if (amount < (config.minTipThreshold || 0)) {
        results.push({ guildId, announced: false, reason: 'below_threshold', tipId: tip.transactionId });
        continue;
      }

      // Post announcement
      let messageId = null;
      try {
        const creatorName = config.mintstarsDisplayName || config.mintstarsUsername || 'Creator';
        messageId = await announcementService.postTipAnnouncement(
          client, guildId, tipperId, tipperName || 'Anonymous', amount, creatorName,
        );
        tip.messageId = messageId;
      } catch (err) {
        console.error(`Error posting tip announcement for guild ${guildId}:`, err);
      }

      results.push({ guildId, announced: !!messageId, tipId: tip.transactionId });
    }

    return results;
  }

  /**
   * Roll a random tip amount.
   */
  rollTipAmount(min = 1, max = 100) {
    const minAmount = Math.max(1, Math.floor(min));
    const maxAmount = Math.max(minAmount, Math.floor(max));
    return Math.floor(Math.random() * (maxAmount - minAmount + 1)) + minAmount;
  }
}

export const tipService = new TipService();
