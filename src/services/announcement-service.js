import { configService } from './config-service.js';
import { createTipEmbed, createContentAnnouncementEmbed } from '../utils/formatters.js';
import { formatTipAnnouncement, formatContentAnnouncement, getDefaultTipTemplate, getDefaultContentTemplate } from '../utils/templates.js';

/**
 * Announcement service for posting content and tip announcements
 */
class AnnouncementService {
  /**
   * Post a tip announcement
   */
  async postTipAnnouncement(client, guildId, fanId, fanName, amount) {
    const config = configService.getCreatorConfig(guildId);
    if (!config) {
      throw new Error('Creator not configured');
    }

    // Check if tip announcements are enabled
    if (!configService.isAnnouncementEnabled(guildId, 'tips')) {
      return null;
    }

    const channelId = config.announcementChannelId;
    if (!channelId) {
      return null; // No channel configured, silently skip
    }

    try {
      const guild = await client.guilds.fetch(guildId);
      const channel = await guild.channels.fetch(channelId);
      
      if (!channel || !channel.isTextBased()) {
        throw new Error('Invalid announcement channel');
      }

      // Get template and format message
      const template = config.tipMessageTemplate || getDefaultTipTemplate();
      const message = formatTipAnnouncement(template, fanId, amount);
      
      // Create embed
      const embed = createTipEmbed(fanName, amount, config.mintsarsUserId || 'Creator');
      
      // Send announcement
      const sentMessage = await channel.send({
        content: message,
        embeds: [embed],
      });

      return sentMessage.id;
    } catch (error) {
      console.error('Error posting tip announcement:', error);
      throw error;
    }
  }

  /**
   * Post a content announcement
   */
  async postContentAnnouncement(client, guildId, contentType, contentUrl) {
    const config = configService.getCreatorConfig(guildId);
    if (!config) {
      throw new Error('Creator not configured');
    }

    // Check if this content type should be announced
    let shouldAnnounce = false;
    
    if (contentType === 'limitedEdition' && configService.isAnnouncementEnabled(guildId, 'limitedEdition')) {
      shouldAnnounce = true;
    } else if (contentType === 'video' && configService.isAnnouncementEnabled(guildId, 'videos')) {
      shouldAnnounce = true;
    } else if (contentType === 'photo' && configService.isAnnouncementEnabled(guildId, 'photos')) {
      shouldAnnounce = true;
    } else if (configService.isAnnouncementEnabled(guildId, 'allPosts')) {
      shouldAnnounce = true;
    }

    if (!shouldAnnounce) {
      return null;
    }

    const channelId = config.announcementChannelId;
    if (!channelId) {
      return null;
    }

    try {
      const guild = await client.guilds.fetch(guildId);
      const channel = await guild.channels.fetch(channelId);
      
      if (!channel || !channel.isTextBased()) {
        throw new Error('Invalid announcement channel');
      }

      // Get creator name
      const creatorName = config.mintsarsUserId || 'Creator';
      
      // Create embed
      const embed = createContentAnnouncementEmbed(contentType, contentUrl, creatorName);
      
      // Send announcement
      const sentMessage = await channel.send({
        embeds: [embed],
      });

      return sentMessage.id;
    } catch (error) {
      console.error('Error posting content announcement:', error);
      throw error;
    }
  }

  /**
   * Check if announcements are configured
   */
  isConfigured(guildId) {
    const config = configService.getCreatorConfig(guildId);
    return config !== null && config.announcementChannelId !== '';
  }
}

export const announcementService = new AnnouncementService();
