import { SlashCommandBuilder } from 'discord.js';
import { tipService } from '../services/tip-service.js';
import { configService } from '../services/config-service.js';
import { createTipLinkEmbed, createErrorEmbed, createInfoEmbed } from '../utils/formatters.js';
import { formatCurrency } from '../utils/formatters.js';

export default {
  data: new SlashCommandBuilder()
    .setName('rolltip')
    .setDescription('Roll the dice and tip a random amount!')
    .addNumberOption(option =>
      option
        .setName('min')
        .setDescription('Minimum tip amount (default: 1)')
        .setRequired(false)
        .setMinValue(0.01),
    )
    .addNumberOption(option =>
      option
        .setName('max')
        .setDescription('Maximum tip amount (default: 100)')
        .setRequired(false)
        .setMaxValue(10000),
    ),

  async execute(interaction) {
    const min = interaction.options.getNumber('min') ?? 1;
    const max = interaction.options.getNumber('max') ?? 100;
    const guildId = interaction.guildId;
    const fanId = interaction.user.id;

    if (min > max) {
      return interaction.reply({
        embeds: [createErrorEmbed('Invalid Range', 'Minimum amount cannot be greater than maximum amount.')],
        ephemeral: true,
      });
    }

    await interaction.deferReply();

    const rolledAmount = tipService.rollTipAmount(min, max);

    const rollEmbed = createInfoEmbed(
      '🎲 Rolling the Dice...',
      `You rolled: **${formatCurrency(rolledAmount)}**!\n\nGenerating your tip link...`,
    );
    await interaction.editReply({ embeds: [rollEmbed] });

    try {
      const config = configService.getCreatorConfig(guildId);
      const creatorName = config?.mintstarsDisplayName || config?.mintstarsUsername || 'Creator';

      const { paymentUrl } = await tipService.generateTipLink(guildId, fanId, rolledAmount);

      const { embed, row } = createTipLinkEmbed(creatorName, rolledAmount, paymentUrl);
      embed.setTitle(`🎲 You Rolled ${formatCurrency(rolledAmount)}!`);

      await interaction.editReply({ embeds: [embed], components: [row] });
    } catch (error) {
      console.error('Error processing rolltip:', error);
      await interaction.editReply({
        embeds: [createErrorEmbed('Tip Failed', `You rolled ${formatCurrency(rolledAmount)}, but the tip link could not be generated: ${error.message}`)],
      });
    }
  },
};
