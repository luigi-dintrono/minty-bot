import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { configService } from '../services/config-service.js';
import { createErrorEmbed, createInfoEmbed } from '../utils/formatters.js';

export default {
  data: new SlashCommandBuilder()
    .setName('mintsars')
    .setDescription('Get the link to the creator\'s Mintsars page'),

  async execute(interaction) {
    const guildId = interaction.guildId;
    const creatorLink = configService.getCreatorPageLink(guildId);

    if (!creatorLink) {
      await interaction.reply({
        embeds: [createErrorEmbed(
          'Not Configured',
          'The creator hasn\'t set up their Mintsars page link yet. Ask them to run `/setup creator-link`.'
        )],
        ephemeral: true,
      });
      return;
    }

    const embed = new EmbedBuilder()
      .setColor(0x00AE86)
      .setTitle('🔗 Creator\'s Mintsars Page')
      .setDescription(`[Visit ${configService.getCreatorConfig(guildId)?.mintsarsUserId || 'Creator'}'s page](${creatorLink})`)
      .setURL(creatorLink)
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};
