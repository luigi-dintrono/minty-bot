import { database } from './database.js';
import { CreatorConfig } from '../models/creator-config.js';

/**
 * Configuration service for managing per-guild creator settings.
 */
class ConfigService {
  getCreatorConfig(guildId) {
    return database.getCreatorConfig(guildId);
  }

  isConfigured(guildId) {
    const config = this.getCreatorConfig(guildId);
    return config !== null && !!config.mintstarsCreatorId;
  }

  updateCreatorConfig(guildId, updates) {
    const existing = this.getCreatorConfig(guildId);
    const config = existing
      ? new CreatorConfig({ ...existing, ...updates, guildId })
      : new CreatorConfig({ ...updates, guildId });
    return database.saveCreatorConfig(guildId, config);
  }

  // ---------------------------------------------------------------------------
  // MintStars identity
  // ---------------------------------------------------------------------------

  /**
   * Store the full MintStars creator profile after a successful link.
   */
  linkCreatorAccount(guildId, { creatorId, username, displayName, avatar, verified, apiToken, linkedBy }) {
    return this.updateCreatorConfig(guildId, {
      mintstarsCreatorId: creatorId,
      mintstarsUsername: username,
      mintstarsDisplayName: displayName,
      mintstarsAvatarUrl: avatar,
      mintstarsVerified: verified,
      mintstarsApiToken: apiToken,
      creatorPageLink: `https://mintstars.com/${username}`,
      tipLink: `https://mintstars.com/${username}/tip`,
      linkedAt: new Date().toISOString(),
      linkedBy,
    });
  }

  /**
   * Store the webhook ID & secret returned by MintStars after registration.
   */
  setWebhookInfo(guildId, webhookId, webhookSecret) {
    return this.updateCreatorConfig(guildId, { webhookId, webhookSecret });
  }

  /**
   * @deprecated Use mintstarsCreatorId on the config directly.
   */
  setMintsarsUserId(guildId, mintsarsUserId) {
    return this.updateCreatorConfig(guildId, { mintstarsCreatorId: mintsarsUserId });
  }

  // ---------------------------------------------------------------------------
  // Links
  // ---------------------------------------------------------------------------

  setTipLink(guildId, tipLink) {
    return this.updateCreatorConfig(guildId, { tipLink });
  }

  setCreatorPageLink(guildId, creatorPageLink) {
    return this.updateCreatorConfig(guildId, { creatorPageLink });
  }

  getTipLink(guildId) {
    return this.getCreatorConfig(guildId)?.tipLink || null;
  }

  getCreatorPageLink(guildId) {
    return this.getCreatorConfig(guildId)?.creatorPageLink || null;
  }

  // ---------------------------------------------------------------------------
  // Announcements
  // ---------------------------------------------------------------------------

  setAnnouncementChannel(guildId, channelId) {
    return this.updateCreatorConfig(guildId, { announcementChannelId: channelId });
  }

  getAnnouncementChannelId(guildId) {
    return this.getCreatorConfig(guildId)?.announcementChannelId || null;
  }

  updateAnnouncementSettings(guildId, settings) {
    const config = this.getCreatorConfig(guildId);
    const currentSettings = config?.announcementSettings || {};
    return this.updateCreatorConfig(guildId, {
      announcementSettings: { ...currentSettings, ...settings },
    });
  }

  isAnnouncementEnabled(guildId, type) {
    const config = this.getCreatorConfig(guildId);
    if (!config) return false;
    const s = config.announcementSettings;
    switch (type) {
      case 'allPosts': return s.allPosts;
      case 'limitedEdition': return s.limitedEdition;
      case 'videos': return s.videos;
      case 'photos': return s.photos;
      case 'tips': return s.tips;
      default: return false;
    }
  }

  // ---------------------------------------------------------------------------
  // Tip threshold
  // ---------------------------------------------------------------------------

  setMinTipThreshold(guildId, amount) {
    return this.updateCreatorConfig(guildId, { minTipThreshold: amount });
  }

  getMinTipThreshold(guildId) {
    return this.getCreatorConfig(guildId)?.minTipThreshold ?? 0;
  }

  // ---------------------------------------------------------------------------
  // Booking
  // ---------------------------------------------------------------------------

  setBookingEnabled(guildId, enabled) {
    return this.updateCreatorConfig(guildId, { bookingEnabled: enabled });
  }

  isBookingEnabled(guildId) {
    return this.getCreatorConfig(guildId)?.bookingEnabled || false;
  }

  setAvailability(guildId, availability) {
    return this.updateCreatorConfig(guildId, { availability });
  }

  getAvailability(guildId) {
    return this.getCreatorConfig(guildId)?.availability || [];
  }

  // ---------------------------------------------------------------------------
  // Templates
  // ---------------------------------------------------------------------------

  setTipMessageTemplate(guildId, template) {
    return this.updateCreatorConfig(guildId, { tipMessageTemplate: template });
  }

  // ---------------------------------------------------------------------------
  // Reverse look-up helpers
  // ---------------------------------------------------------------------------

  /**
   * Get all guild IDs linked to a given MintStars creator ID.
   */
  getGuildsByCreatorId(creatorId) {
    return database.getGuildsByCreatorId(creatorId);
  }
}

export const configService = new ConfigService();
