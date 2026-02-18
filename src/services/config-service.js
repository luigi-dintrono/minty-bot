import { database } from './database.js';
import { CreatorConfig } from '../models/creator-config.js';

/**
 * Configuration service for managing creator settings
 */
class ConfigService {
  /**
   * Get creator configuration for a guild
   */
  getCreatorConfig(guildId) {
    return database.getCreatorConfig(guildId);
  }

  /**
   * Check if creator is configured
   */
  isConfigured(guildId) {
    const config = this.getCreatorConfig(guildId);
    return config !== null && config.mintsarsUserId !== '';
  }

  /**
   * Update creator configuration
   */
  updateCreatorConfig(guildId, updates) {
    const existing = this.getCreatorConfig(guildId);
    const config = existing 
      ? new CreatorConfig({ ...existing, ...updates, guildId })
      : new CreatorConfig({ ...updates, guildId });
    
    return database.saveCreatorConfig(guildId, config);
  }

  /**
   * Set Mintsars user ID
   */
  setMintsarsUserId(guildId, mintsarsUserId) {
    return this.updateCreatorConfig(guildId, { mintsarsUserId });
  }

  /**
   * Set tip link
   */
  setTipLink(guildId, tipLink) {
    return this.updateCreatorConfig(guildId, { tipLink });
  }

  /**
   * Set creator page link
   */
  setCreatorPageLink(guildId, creatorPageLink) {
    return this.updateCreatorConfig(guildId, { creatorPageLink });
  }

  /**
   * Set announcement channel
   */
  setAnnouncementChannel(guildId, channelId) {
    return this.updateCreatorConfig(guildId, { announcementChannelId: channelId });
  }

  /**
   * Update announcement settings
   */
  updateAnnouncementSettings(guildId, settings) {
    const config = this.getCreatorConfig(guildId);
    const currentSettings = config?.announcementSettings || {};
    
    return this.updateCreatorConfig(guildId, {
      announcementSettings: {
        ...currentSettings,
        ...settings,
      },
    });
  }

  /**
   * Set booking enabled status
   */
  setBookingEnabled(guildId, enabled) {
    return this.updateCreatorConfig(guildId, { bookingEnabled: enabled });
  }

  /**
   * Set availability slots
   */
  setAvailability(guildId, availability) {
    return this.updateCreatorConfig(guildId, { availability });
  }

  /**
   * Set tip message template
   */
  setTipMessageTemplate(guildId, template) {
    return this.updateCreatorConfig(guildId, { tipMessageTemplate: template });
  }

  /**
   * Get tip link for a guild
   */
  getTipLink(guildId) {
    const config = this.getCreatorConfig(guildId);
    return config?.tipLink || null;
  }

  /**
   * Get creator page link for a guild
   */
  getCreatorPageLink(guildId) {
    const config = this.getCreatorConfig(guildId);
    return config?.creatorPageLink || null;
  }

  /**
   * Get announcement channel ID
   */
  getAnnouncementChannelId(guildId) {
    const config = this.getCreatorConfig(guildId);
    return config?.announcementChannelId || null;
  }

  /**
   * Check if announcement type is enabled
   */
  isAnnouncementEnabled(guildId, type) {
    const config = this.getCreatorConfig(guildId);
    if (!config) return false;
    
    const settings = config.announcementSettings;
    switch (type) {
      case 'allPosts':
        return settings.allPosts;
      case 'limitedEdition':
        return settings.limitedEdition;
      case 'videos':
        return settings.videos;
      case 'photos':
        return settings.photos;
      case 'tips':
        return settings.tips;
      default:
        return false;
    }
  }

  /**
   * Get booking availability
   */
  getAvailability(guildId) {
    const config = this.getCreatorConfig(guildId);
    return config?.availability || [];
  }

  /**
   * Check if booking is enabled
   */
  isBookingEnabled(guildId) {
    const config = this.getCreatorConfig(guildId);
    return config?.bookingEnabled || false;
  }
}

export const configService = new ConfigService();
