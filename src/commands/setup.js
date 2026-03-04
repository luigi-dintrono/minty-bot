import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } from 'discord.js';
import { configService } from '../services/config-service.js';
import { mintstarsAPI } from '../services/mintstars-api.js';
import { validateUrl } from '../utils/validators.js';
import { createSuccessEmbed, createErrorEmbed, createInfoEmbed } from '../utils/formatters.js';
import { BOT_CONFIG } from '../config/bot-config.js';

export default {
  data: new SlashCommandBuilder()
    .setName('setup')
    .setDescription('Set up your MintStars creator configuration')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand(sub =>
      sub
        .setName('account')
        .setDescription('Link your MintStars creator account')
        .addStringOption(opt =>
          opt.setName('token').setDescription('Your MintStars API / auth token').setRequired(true),
        ),
    )
    .addSubcommand(sub =>
      sub
        .setName('tip-link')
        .setDescription('Set your tip link')
        .addStringOption(opt =>
          opt.setName('url').setDescription('Your MintStars tip link').setRequired(true),
        ),
    )
    .addSubcommand(sub =>
      sub
        .setName('creator-link')
        .setDescription('Set your creator page link')
        .addStringOption(opt =>
          opt.setName('url').setDescription('Your MintStars creator page URL').setRequired(true),
        ),
    )
    .addSubcommand(sub =>
      sub
        .setName('announcements')
        .setDescription('Configure announcement settings')
        .addChannelOption(opt =>
          opt.setName('channel').setDescription('Channel for announcements').setRequired(true),
        )
        .addBooleanOption(opt => opt.setName('all-posts').setDescription('Announce all posts'))
        .addBooleanOption(opt => opt.setName('limited-edition').setDescription('Announce limited edition content'))
        .addBooleanOption(opt => opt.setName('videos').setDescription('Announce videos'))
        .addBooleanOption(opt => opt.setName('photos').setDescription('Announce photos'))
        .addBooleanOption(opt => opt.setName('tips').setDescription('Announce tips')),
    )
    .addSubcommand(sub =>
      sub
        .setName('tip-threshold')
        .setDescription('Set the minimum tip amount that triggers an announcement')
        .addNumberOption(opt =>
          opt
            .setName('amount')
            .setDescription('Minimum tip amount in USD (0 to announce all)')
            .setRequired(true)
            .setMinValue(0),
        ),
    )
    .addSubcommand(sub =>
      sub
        .setName('booking')
        .setDescription('Configure booking availability')
        .addBooleanOption(opt =>
          opt.setName('enabled').setDescription('Enable booking system').setRequired(true),
        ),
    )
    .addSubcommand(sub =>
      sub
        .setName('availability')
        .setDescription('Set your booking availability')
        .addStringOption(opt =>
          opt
            .setName('day')
            .setDescription('Day of the week')
            .setRequired(true)
            .addChoices(
              { name: 'Monday', value: 'Monday' },
              { name: 'Tuesday', value: 'Tuesday' },
              { name: 'Wednesday', value: 'Wednesday' },
              { name: 'Thursday', value: 'Thursday' },
              { name: 'Friday', value: 'Friday' },
              { name: 'Saturday', value: 'Saturday' },
              { name: 'Sunday', value: 'Sunday' },
            ),
        )
        .addStringOption(opt =>
          opt.setName('times').setDescription('Comma-separated time slots (e.g. "10:00 AM, 2:00 PM")').setRequired(true),
        ),
    )
    .addSubcommand(sub =>
      sub
        .setName('tip-template')
        .setDescription('Set custom tip announcement message template')
        .addStringOption(opt =>
          opt.setName('template').setDescription('Template with ${fan} and ${amount} variables').setRequired(true),
        ),
    )
    .addSubcommand(sub =>
      sub.setName('view').setDescription('View your current configuration'),
    )
    .addSubcommand(sub =>
      sub.setName('unlink').setDescription('Unlink MintStars account from this server'),
    ),

  async execute(interaction) {
    const subcommand = interaction.options.getSubcommand();
    const guildId = interaction.guildId;

    try {
      switch (subcommand) {
        case 'account':
          return await handleAccount(interaction, guildId);
        case 'tip-link':
          return await handleTipLink(interaction, guildId);
        case 'creator-link':
          return await handleCreatorLink(interaction, guildId);
        case 'announcements':
          return await handleAnnouncements(interaction, guildId);
        case 'tip-threshold':
          return await handleTipThreshold(interaction, guildId);
        case 'booking':
          return await handleBooking(interaction, guildId);
        case 'availability':
          return await handleAvailability(interaction, guildId);
        case 'tip-template':
          return await handleTipTemplate(interaction, guildId);
        case 'view':
          return await handleView(interaction, guildId);
        case 'unlink':
          return await handleUnlink(interaction, guildId);
      }
    } catch (error) {
      console.error('Error in setup command:', error);
      const msg = {
        embeds: [createErrorEmbed('Error', 'An error occurred while processing your request.')],
        ephemeral: true,
      };
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(msg);
      } else {
        await interaction.reply(msg);
      }
    }
  },
};

// ---------------------------------------------------------------------------
// Sub-command handlers
// ---------------------------------------------------------------------------

async function handleAccount(interaction, guildId) {
  const token = interaction.options.getString('token');
  await interaction.deferReply({ ephemeral: true });

  try {
    // Validate the token with MintStars and fetch creator profile
    const profile = await mintstarsAPI.validateCreatorToken(token);

    if (!profile?.id) {
      return await interaction.editReply({
        embeds: [createErrorEmbed('Authentication Failed', 'Could not verify creator account. Please check your token.')],
      });
    }

    // Persist the link between this guild and the creator
    configService.linkCreatorAccount(guildId, {
      creatorId: profile.id,
      username: profile.username,
      displayName: profile.displayName,
      avatar: profile.avatar,
      verified: profile.verified,
      apiToken: token,
      linkedBy: interaction.user.id,
    });

    // Attempt to register webhooks with MintStars
    try {
      const webhookUrl = buildWebhookBaseUrl();
      if (webhookUrl) {
        const wh = await mintstarsAPI.registerWebhook(token, webhookUrl, [
          'tip.received',
          'media.published',
        ]);
        configService.setWebhookInfo(guildId, wh.webhookId, wh.secret);
      }
    } catch (whErr) {
      console.warn('Could not auto-register webhooks with MintStars:', whErr.message);
    }

    const embed = new EmbedBuilder()
      .setColor(0x57F287)
      .setTitle('✅ MintStars Account Linked')
      .setDescription(
        `Successfully linked to **${profile.displayName}** (@${profile.username})`
      )
      .addFields(
        { name: 'Creator ID', value: profile.id, inline: true },
        { name: 'Verified', value: profile.verified ? 'Yes' : 'No', inline: true },
      )
      .setThumbnail(profile.avatar || null)
      .setTimestamp()
      .setFooter({ text: 'MintStars' });

    await interaction.editReply({ embeds: [embed] });
  } catch (error) {
    await interaction.editReply({
      embeds: [createErrorEmbed('Authentication Failed', error.message)],
    });
  }
}

async function handleTipLink(interaction, guildId) {
  const url = interaction.options.getString('url');
  const v = validateUrl(url);
  if (!v.valid) {
    return interaction.reply({ embeds: [createErrorEmbed('Invalid URL', v.error)], ephemeral: true });
  }
  configService.setTipLink(guildId, url);
  await interaction.reply({
    embeds: [createSuccessEmbed('Tip Link Set', `Tip link configured: ${url}`)],
    ephemeral: true,
  });
}

async function handleCreatorLink(interaction, guildId) {
  const url = interaction.options.getString('url');
  const v = validateUrl(url);
  if (!v.valid) {
    return interaction.reply({ embeds: [createErrorEmbed('Invalid URL', v.error)], ephemeral: true });
  }
  configService.setCreatorPageLink(guildId, url);
  await interaction.reply({
    embeds: [createSuccessEmbed('Creator Link Set', `Creator page link configured: ${url}`)],
    ephemeral: true,
  });
}

async function handleAnnouncements(interaction, guildId) {
  const channel = interaction.options.getChannel('channel');
  if (!channel.isTextBased()) {
    return interaction.reply({
      embeds: [createErrorEmbed('Invalid Channel', 'Please select a text channel.')],
      ephemeral: true,
    });
  }

  configService.setAnnouncementChannel(guildId, channel.id);

  const settings = {};
  const fields = { 'all-posts': 'allPosts', 'limited-edition': 'limitedEdition', videos: 'videos', photos: 'photos', tips: 'tips' };
  for (const [optName, key] of Object.entries(fields)) {
    const val = interaction.options.getBoolean(optName);
    if (val !== null) settings[key] = val;
  }
  if (Object.keys(settings).length > 0) {
    configService.updateAnnouncementSettings(guildId, settings);
  }

  await interaction.reply({
    embeds: [createSuccessEmbed('Announcements Configured', `Announcement channel set to: ${channel}\nSettings updated.`)],
    ephemeral: true,
  });
}

async function handleTipThreshold(interaction, guildId) {
  const amount = interaction.options.getNumber('amount');
  configService.setMinTipThreshold(guildId, amount);
  const desc = amount > 0
    ? `Only tips of **$${amount.toFixed(2)}** or more will be announced.`
    : 'All tips will be announced.';
  await interaction.reply({
    embeds: [createSuccessEmbed('Tip Threshold Updated', desc)],
    ephemeral: true,
  });
}

async function handleBooking(interaction, guildId) {
  const enabled = interaction.options.getBoolean('enabled');
  configService.setBookingEnabled(guildId, enabled);
  await interaction.reply({
    embeds: [createSuccessEmbed(
      'Booking System',
      `Booking system ${enabled ? 'enabled' : 'disabled'}.\nUse \`/setup availability\` to set your available time slots.`,
    )],
    ephemeral: true,
  });
}

async function handleAvailability(interaction, guildId) {
  const day = interaction.options.getString('day');
  const timesString = interaction.options.getString('times');
  const timeSlots = timesString.split(',').map(t => t.trim()).filter(Boolean);

  if (timeSlots.length === 0) {
    return interaction.reply({
      embeds: [createErrorEmbed('Invalid Times', 'Please provide at least one time slot.')],
      ephemeral: true,
    });
  }

  const current = configService.getAvailability(guildId).filter(a => a.day !== day);
  current.push({ day, timeSlots });
  configService.setAvailability(guildId, current);

  await interaction.reply({
    embeds: [createSuccessEmbed(
      'Availability Set',
      `Set availability for **${day}**: ${timeSlots.join(', ')}\n\nYou can set availability for other days by running this command again.`,
    )],
    ephemeral: true,
  });
}

async function handleTipTemplate(interaction, guildId) {
  const template = interaction.options.getString('template');
  configService.setTipMessageTemplate(guildId, template);
  await interaction.reply({
    embeds: [createSuccessEmbed('Template Set', 'Tip message template updated.')],
    ephemeral: true,
  });
}

async function handleView(interaction, guildId) {
  const config = configService.getCreatorConfig(guildId);

  if (!config) {
    return interaction.reply({
      embeds: [createInfoEmbed('No Configuration', 'You haven\'t set up your configuration yet. Use `/setup account` to get started.')],
      ephemeral: true,
    });
  }

  const s = config.announcementSettings;
  const embed = new EmbedBuilder()
    .setColor(0x5865F2)
    .setTitle('Current Configuration')
    .addFields(
      { name: 'MintStars Creator', value: config.mintstarsUsername ? `@${config.mintstarsUsername} (${config.mintstarsCreatorId})` : 'Not linked', inline: false },
      { name: 'Verified', value: config.mintstarsVerified ? 'Yes' : 'No', inline: true },
      { name: 'Linked At', value: config.linkedAt || 'N/A', inline: true },
      { name: 'Tip Link', value: config.tipLink || 'Not set', inline: false },
      { name: 'Creator Page', value: config.creatorPageLink || 'Not set', inline: false },
      { name: 'Announcement Channel', value: config.announcementChannelId ? `<#${config.announcementChannelId}>` : 'Not set', inline: true },
      { name: 'Min Tip Threshold', value: config.minTipThreshold > 0 ? `$${config.minTipThreshold.toFixed(2)}` : 'None (all tips)', inline: true },
      { name: 'Booking Enabled', value: config.bookingEnabled ? 'Yes' : 'No', inline: true },
      {
        name: 'Announcement Settings',
        value:
          `All Posts: ${s.allPosts ? '✅' : '❌'}\n` +
          `Limited Edition: ${s.limitedEdition ? '✅' : '❌'}\n` +
          `Videos: ${s.videos ? '✅' : '❌'}\n` +
          `Photos: ${s.photos ? '✅' : '❌'}\n` +
          `Tips: ${s.tips ? '✅' : '❌'}`,
        inline: false,
      },
      { name: 'Webhook Registered', value: config.webhookId ? `Yes (${config.webhookId})` : 'No', inline: true },
    )
    .setTimestamp();

  if (config.mintstarsAvatarUrl) embed.setThumbnail(config.mintstarsAvatarUrl);

  await interaction.reply({ embeds: [embed], ephemeral: true });
}

async function handleUnlink(interaction, guildId) {
  const config = configService.getCreatorConfig(guildId);

  if (!config?.mintstarsCreatorId) {
    return interaction.reply({
      embeds: [createInfoEmbed('Not Linked', 'This server is not linked to a MintStars account.')],
      ephemeral: true,
    });
  }

  // Try to unregister the webhook if we have one
  if (config.webhookId && config.mintstarsApiToken) {
    try {
      await mintstarsAPI.unregisterWebhook(config.mintstarsApiToken, config.webhookId);
    } catch (err) {
      console.warn('Could not unregister webhook during unlink:', err.message);
    }
  }

  const username = config.mintstarsUsername;
  configService.updateCreatorConfig(guildId, {
    mintstarsCreatorId: '',
    mintstarsUsername: '',
    mintstarsDisplayName: '',
    mintstarsAvatarUrl: '',
    mintstarsVerified: false,
    mintstarsApiToken: '',
    webhookId: '',
    webhookSecret: '',
    linkedAt: null,
    linkedBy: '',
  });

  await interaction.reply({
    embeds: [createSuccessEmbed('Account Unlinked', `MintStars account @${username || 'unknown'} has been unlinked from this server.`)],
    ephemeral: true,
  });
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function buildWebhookBaseUrl() {
  const host = process.env.WEBHOOK_PUBLIC_URL;
  if (host) return host.replace(/\/$/, '');

  const port = BOT_CONFIG.webhookPort;
  if (port) return `http://localhost:${port}`;

  return null;
}
