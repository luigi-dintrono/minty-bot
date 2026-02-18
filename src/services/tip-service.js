import { mintsarsAPI } from './mintsars-api.js';
import { database } from './database.js';
import { configService } from './config-service.js';
import { announcementService } from './announcement-service.js';
import { validateAmount } from '../utils/validators.js';
import { Tip } from '../models/tip.js';

/**
 * Tip service for processing tips
 */
class TipService {
  /**
   * Process a tip
   * @param {Object} client - Discord client
   * @param {string} guildId - Discord guild ID
   * @param {string} fanId - Discord user ID of the fan
   * @param {string} fanName - Display name of the fan
   * @param {number} amount - Tip amount
   * @returns {Promise<Object>} Tip result
   */
  async processTip(client, guildId, fanId, fanName, amount) {
    // Validate amount
    const validation = validateAmount(amount);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    const validatedAmount = validation.amount;

    // Get creator config
    const config = configService.getCreatorConfig(guildId);
    if (!config || !config.mintsarsUserId) {
      throw new Error('Creator not configured. Please run /setup first.');
    }

    // Process tip via Mintsars API
    let transaction;
    try {
      const result = await mintsarsAPI.processTip(
        config.mintsarsUserId,
        validatedAmount,
        fanId
      );
      
      if (!result.success) {
        throw new Error('Failed to process tip');
      }
      
      transaction = result.transaction;
    } catch (error) {
      console.error('Error processing tip:', error);
      throw new Error(`Failed to process tip: ${error.message}`);
    }

    // Create tip record
    const tip = new Tip({
      guildId,
      creatorId: config.mintsarsUserId,
      fanId,
      amount: validatedAmount,
      transactionId: transaction.id,
    });

    database.createTip(guildId, tip);

    // Post announcement if enabled
    let messageId = null;
    try {
      messageId = await announcementService.postTipAnnouncement(
        client,
        guildId,
        fanId,
        fanName,
        validatedAmount
      );
      
      if (messageId) {
        tip.messageId = messageId;
        // Update tip record with message ID
        const tips = database.getTips(guildId);
        const tipIndex = tips.findIndex(t => t.transactionId === transaction.id);
        if (tipIndex !== -1) {
          tips[tipIndex].messageId = messageId;
        }
      }
    } catch (error) {
      console.error('Error posting tip announcement:', error);
      // Don't fail the tip if announcement fails
    }

    return {
      success: true,
      transaction,
      tip,
      announcementPosted: messageId !== null,
    };
  }

  /**
   * Roll a random tip amount
   * @param {number} min - Minimum amount
   * @param {number} max - Maximum amount
   * @returns {number} Random amount
   */
  rollTipAmount(min = 1, max = 100) {
    const minAmount = Math.max(1, Math.floor(min));
    const maxAmount = Math.max(minAmount, Math.floor(max));
    
    return Math.floor(Math.random() * (maxAmount - minAmount + 1)) + minAmount;
  }
}

export const tipService = new TipService();
