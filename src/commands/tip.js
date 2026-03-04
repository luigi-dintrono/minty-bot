import { SlashCommandBuilder } from 'discord.js';
import { tipService } from '../services/tip-service.js';
import { configService } from '../services/config-service.js';
import { createTipLinkEmbed, createErrorEmbed } from '../utils/formatters.js';
import { formatCurrency } from '../utils/formatters.js';

export default {
  data: new SlashCommandBuilder()
    .setName('tip')
    .setDescription('Send a tip to the creator')
    .addNumberOption(option =>
      option
        .setName('amount')
        .setDescription('Tip amount in USD')
        .setRequired(true)
        .setMinValue(0.01)
        .setMaxValue(10000),
    ),

  async execute(interaction) {
    const amount = interaction.options.getNumber('amount');
    const guildId = interaction.guildId;
    const fanId = interaction.user.id;

    await interaction.deferReply({ ephemeral: true });

    try {
      const config = configService.getCreatorConfig(guildId);
      const creatorName = config?.mintstarsDisplayName || config?.mintstarsUsername || 'Creator';

      const { paymentUrl } = await tipService.generateTipLink(guildId, fanId, amount);

      const { embed, row } = createTipLinkEmbed(creatorName, amount, paymentUrl);

      await interaction.editReply({ embeds: [embed], components: [row] });
    } catch (error) {
      console.error('Error processing tip:', error);
      await interaction.editReply({
        embeds: [createErrorEmbed('Tip Failed', error.message)],
      });
    }
  },
};
