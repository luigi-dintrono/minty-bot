import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { configService } from '../services/config-service.js';
import { createErrorEmbed } from '../utils/formatters.js';

export default {
  data: new SlashCommandBuilder()
    .setName('mintsars')
    .setDescription('Get the link to the creator\'s MintStars page'),

  async execute(interaction) {
    const guildId = interaction.guildId;
    const config = configService.getCreatorConfig(guildId);
    const creatorLink = config?.creatorPageLink;

    if (!creatorLink) {
      return interaction.reply({
        embeds: [createErrorEmbed(
          'Not Configured',
          'The creator hasn\'t linked their MintStars account yet. Ask them to run `/setup account`.',
        )],
        ephemeral: true,
      });
    }

    const creatorName = config.mintstarsDisplayName || config.mintstarsUsername || 'Creator';

    const embed = new EmbedBuilder()
      .setColor(0x00AE86)
      .setTitle(`🔗 ${creatorName}'s MintStars Page`)
      .setDescription(`[Visit ${creatorName}'s page](${creatorLink})`)
      .setURL(creatorLink)
      .setTimestamp()
      .setFooter({ text: 'MintStars' });

    if (config.mintstarsAvatarUrl) embed.setThumbnail(config.mintstarsAvatarUrl);

    await interaction.reply({ embeds: [embed] });
  },
};
