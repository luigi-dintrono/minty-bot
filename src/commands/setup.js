import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { configService } from '../services/config-service.js';
import { mintsarsAPI } from '../services/mintsars-api.js';
import { validateUrl } from '../utils/validators.js';
import { createSuccessEmbed, createErrorEmbed, createInfoEmbed } from '../utils/formatters.js';

export default {
  data: new SlashCommandBuilder()
    .setName('setup')
    .setDescription('Set up your Mintsars creator configuration')
    .addSubcommand(subcommand =>
      subcommand
        .setName('account')
        .setDescription('Link your Mintsars account')
        .addStringOption(option =>
          option
            .setName('token')
            .setDescription('Your Mintsars authentication token')
            .setRequired(true)
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('tip-link')
        .setDescription('Set your tip link')
        .addStringOption(option =>
          option
            .setName('url')
            .setDescription('Your Mintsars tip link')
            .setRequired(true)
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('creator-link')
        .setDescription('Set your creator page link')
        .addStringOption(option =>
          option
            .setName('url')
            .setDescription('Your Mintsars creator page URL')
            .setRequired(true)
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('announcements')
        .setDescription('Configure announcement settings')
        .addChannelOption(option =>
          option
            .setName('channel')
            .setDescription('Channel for announcements')
            .setRequired(true)
        )
        .addBooleanOption(option =>
          option
            .setName('all-posts')
            .setDescription('Announce all posts')
            .setRequired(false)
        )
        .addBooleanOption(option =>
          option
            .setName('limited-edition')
            .setDescription('Announce limited edition content')
            .setRequired(false)
        )
        .addBooleanOption(option =>
          option
            .setName('videos')
            .setDescription('Announce videos')
            .setRequired(false)
        )
        .addBooleanOption(option =>
          option
            .setName('photos')
            .setDescription('Announce photos')
            .setRequired(false)
        )
        .addBooleanOption(option =>
          option
            .setName('tips')
            .setDescription('Announce tips')
            .setRequired(false)
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('booking')
        .setDescription('Configure booking availability')
        .addBooleanOption(option =>
          option
            .setName('enabled')
            .setDescription('Enable booking system')
            .setRequired(true)
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('availability')
        .setDescription('Set your booking availability')
        .addStringOption(option =>
          option
            .setName('day')
            .setDescription('Day of the week (Monday, Tuesday, etc.)')
            .setRequired(true)
            .addChoices(
              { name: 'Monday', value: 'Monday' },
              { name: 'Tuesday', value: 'Tuesday' },
              { name: 'Wednesday', value: 'Wednesday' },
              { name: 'Thursday', value: 'Thursday' },
              { name: 'Friday', value: 'Friday' },
              { name: 'Saturday', value: 'Saturday' },
              { name: 'Sunday', value: 'Sunday' }
            )
        )
        .addStringOption(option =>
          option
            .setName('times')
            .setDescription('Comma-separated time slots (e.g., "10:00 AM, 2:00 PM, 6:00 PM")')
            .setRequired(true)
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('tip-template')
        .setDescription('Set custom tip message template')
        .addStringOption(option =>
          option
            .setName('template')
            .setDescription('Template with ${fan} and ${amount} variables')
            .setRequired(true)
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('view')
        .setDescription('View your current configuration')
    ),

  async execute(interaction) {
    const subcommand = interaction.options.getSubcommand();
    const guildId = interaction.guildId;

    try {
      switch (subcommand) {
        case 'account': {
          const token = interaction.options.getString('token');
          
          await interaction.deferReply({ ephemeral: true });
          
          try {
            const result = await mintsarsAPI.authenticateUser(token);
            
            if (result.success) {
              configService.setMintsarsUserId(guildId, result.user.id);
              
              await interaction.editReply({
                embeds: [createSuccessEmbed(
                  'Account Linked',
                  `Successfully linked account: **${result.user.displayName}** (${result.user.username})`
                )],
              });
            }
          } catch (error) {
            await interaction.editReply({
              embeds: [createErrorEmbed('Authentication Failed', error.message)],
            });
          }
          break;
        }

        case 'tip-link': {
          const url = interaction.options.getString('url');
          const validation = validateUrl(url);
          
          if (!validation.valid) {
            await interaction.reply({
              embeds: [createErrorEmbed('Invalid URL', validation.error)],
              ephemeral: true,
            });
            return;
          }
          
          configService.setTipLink(guildId, url);
          
          await interaction.reply({
            embeds: [createSuccessEmbed('Tip Link Set', `Tip link configured: ${url}`)],
            ephemeral: true,
          });
          break;
        }

        case 'creator-link': {
          const url = interaction.options.getString('url');
          const validation = validateUrl(url);
          
          if (!validation.valid) {
            await interaction.reply({
              embeds: [createErrorEmbed('Invalid URL', validation.error)],
              ephemeral: true,
            });
            return;
          }
          
          configService.setCreatorPageLink(guildId, url);
          
          await interaction.reply({
            embeds: [createSuccessEmbed('Creator Link Set', `Creator page link configured: ${url}`)],
            ephemeral: true,
          });
          break;
        }

        case 'announcements': {
          const channel = interaction.options.getChannel('channel');
          
          if (!channel.isTextBased()) {
            await interaction.reply({
              embeds: [createErrorEmbed('Invalid Channel', 'Please select a text channel.')],
              ephemeral: true,
            });
            return;
          }
          
          configService.setAnnouncementChannel(guildId, channel.id);
          
          const settings = {};
          const allPosts = interaction.options.getBoolean('all-posts');
          const limitedEdition = interaction.options.getBoolean('limited-edition');
          const videos = interaction.options.getBoolean('videos');
          const photos = interaction.options.getBoolean('photos');
          const tips = interaction.options.getBoolean('tips');
          
          if (allPosts !== null) settings.allPosts = allPosts;
          if (limitedEdition !== null) settings.limitedEdition = limitedEdition;
          if (videos !== null) settings.videos = videos;
          if (photos !== null) settings.photos = photos;
          if (tips !== null) settings.tips = tips;
          
          if (Object.keys(settings).length > 0) {
            configService.updateAnnouncementSettings(guildId, settings);
          }
          
          await interaction.reply({
            embeds: [createSuccessEmbed(
              'Announcements Configured',
              `Announcement channel set to: ${channel}\nSettings updated.`
            )],
            ephemeral: true,
          });
          break;
        }

        case 'booking': {
          const enabled = interaction.options.getBoolean('enabled');
          
          configService.setBookingEnabled(guildId, enabled);
          
          await interaction.reply({
            embeds: [createSuccessEmbed(
              'Booking System',
              `Booking system ${enabled ? 'enabled' : 'disabled'}.\nUse \`/setup availability\` to set your available time slots.`
            )],
            ephemeral: true,
          });
          break;
        }

        case 'availability': {
          const day = interaction.options.getString('day');
          const timesString = interaction.options.getString('times');
          
          // Parse time slots
          const timeSlots = timesString.split(',').map(t => t.trim()).filter(t => t.length > 0);
          
          if (timeSlots.length === 0) {
            await interaction.reply({
              embeds: [createErrorEmbed('Invalid Times', 'Please provide at least one time slot.')],
              ephemeral: true,
            });
            return;
          }
          
          // Get current availability
          const currentAvailability = configService.getAvailability(guildId);
          
          // Remove existing entry for this day if it exists
          const filtered = currentAvailability.filter(a => a.day !== day);
          
          // Add new entry
          filtered.push({ day, timeSlots });
          
          configService.setAvailability(guildId, filtered);
          
          await interaction.reply({
            embeds: [createSuccessEmbed(
              'Availability Set',
              `Set availability for **${day}**: ${timeSlots.join(', ')}\n\nYou can set availability for other days by running this command again.`
            )],
            ephemeral: true,
          });
          break;
        }

        case 'tip-template': {
          const template = interaction.options.getString('template');
          
          configService.setTipMessageTemplate(guildId, template);
          
          await interaction.reply({
            embeds: [createSuccessEmbed('Template Set', `Tip message template updated.`)],
            ephemeral: true,
          });
          break;
        }

        case 'view': {
          const config = configService.getCreatorConfig(guildId);
          
          if (!config) {
            await interaction.reply({
              embeds: [createInfoEmbed('No Configuration', 'You haven\'t set up your configuration yet. Use `/setup` subcommands to configure.')],
              ephemeral: true,
            });
            return;
          }
          
          const embed = new EmbedBuilder()
            .setColor(0x5865F2)
            .setTitle('Current Configuration')
            .addFields(
              { name: 'Mintsars User ID', value: config.mintsarsUserId || 'Not set', inline: true },
              { name: 'Tip Link', value: config.tipLink || 'Not set', inline: true },
              { name: 'Creator Page', value: config.creatorPageLink || 'Not set', inline: true },
              { name: 'Announcement Channel', value: config.announcementChannelId ? `<#${config.announcementChannelId}>` : 'Not set', inline: true },
              { name: 'Booking Enabled', value: config.bookingEnabled ? 'Yes' : 'No', inline: true },
              { name: 'Announcement Settings', 
                value: `All Posts: ${config.announcementSettings.allPosts ? '✅' : '❌'}\n` +
                       `Limited Edition: ${config.announcementSettings.limitedEdition ? '✅' : '❌'}\n` +
                       `Videos: ${config.announcementSettings.videos ? '✅' : '❌'}\n` +
                       `Photos: ${config.announcementSettings.photos ? '✅' : '❌'}\n` +
                       `Tips: ${config.announcementSettings.tips ? '✅' : '❌'}`,
                inline: false }
            )
            .setTimestamp();
          
          await interaction.reply({
            embeds: [embed],
            ephemeral: true,
          });
          break;
        }
      }
    } catch (error) {
      console.error('Error in setup command:', error);
      await interaction.reply({
        embeds: [createErrorEmbed('Error', 'An error occurred while processing your request.')],
        ephemeral: true,
      });
    }
  },
};
