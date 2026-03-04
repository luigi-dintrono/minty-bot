import { configService } from './config-service.js';
import { createTipEmbed, createContentAnnouncementEmbed } from '../utils/formatters.js';
import { formatTipAnnouncement, getDefaultTipTemplate } from '../utils/templates.js';

/**
 * Announcement service – posts tip and content announcements to the configured
 * Discord channel for each guild.
 */
class AnnouncementService {
  /**
   * Post a tip announcement.
   *
   * @param {Object} client      - Discord client
   * @param {string} guildId     - Guild to post in
   * @param {string} fanId       - Discord user ID (or platform user ID) of the tipper
   * @param {string} fanName     - Display name of the tipper
   * @param {number} amount      - Tip amount
   * @param {string} creatorName - Creator display name (optional override)
   * @returns {Promise<string|null>} Sent message ID or null if skipped
   */
  async postTipAnnouncement(client, guildId, fanId, fanName, amount, creatorName) {
    const config = configService.getCreatorConfig(guildId);
    if (!config) throw new Error('Creator not configured');

    if (!configService.isAnnouncementEnabled(guildId, 'tips')) return null;

    const channelId = config.announcementChannelId;
    if (!channelId) return null;

    try {
      const guild = await client.guilds.fetch(guildId);
      const channel = await guild.channels.fetch(channelId);
      if (!channel?.isTextBased()) throw new Error('Invalid announcement channel');

      const displayCreator = creatorName || config.mintstarsDisplayName || config.mintstarsUsername || 'Creator';

      const template = config.tipMessageTemplate || getDefaultTipTemplate();
      const message = formatTipAnnouncement(template, fanId, amount);

      const embed = createTipEmbed(fanName, amount, displayCreator);

      const sent = await channel.send({ content: message, embeds: [embed] });
      return sent.id;
    } catch (error) {
      console.error('Error posting tip announcement:', error);
      throw error;
    }
  }

  /**
   * Post a content / media announcement.
   *
   * @param {Object} client      - Discord client
   * @param {string} guildId     - Guild to post in
   * @param {string} contentType - e.g. 'video', 'photo', 'post', 'limitedEdition'
   * @param {string} contentUrl  - Direct URL to the content
   * @param {string} mediaTitle  - Human-readable title of the media (optional)
   * @returns {Promise<string|null>}
   */
  async postContentAnnouncement(client, guildId, contentType, contentUrl, mediaTitle) {
    const config = configService.getCreatorConfig(guildId);
    if (!config) throw new Error('Creator not configured');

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

    if (!shouldAnnounce) return null;

    const channelId = config.announcementChannelId;
    if (!channelId) return null;

    try {
      const guild = await client.guilds.fetch(guildId);
      const channel = await guild.channels.fetch(channelId);
      if (!channel?.isTextBased()) throw new Error('Invalid announcement channel');

      const creatorName = config.mintstarsDisplayName || config.mintstarsUsername || 'Creator';
      const embed = createContentAnnouncementEmbed(contentType, contentUrl, creatorName, mediaTitle);

      const sent = await channel.send({ embeds: [embed] });
      return sent.id;
    } catch (error) {
      console.error('Error posting content announcement:', error);
      throw error;
    }
  }

  isConfigured(guildId) {
    const config = configService.getCreatorConfig(guildId);
    return config !== null && config.announcementChannelId !== '';
  }
}

export const announcementService = new AnnouncementService();
