import { SlashCommandBuilder } from 'discord.js';
import { tipService } from '../services/tip-service.js';
import { createSuccessEmbed, createErrorEmbed } from '../utils/formatters.js';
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
        .setMaxValue(10000)
    ),

  async execute(interaction) {
    const amount = interaction.options.getNumber('amount');
    const guildId = interaction.guildId;
    const fanId = interaction.user.id;
    const fanName = interaction.user.displayName || interaction.user.username;

    await interaction.deferReply({ ephemeral: true });

    try {
      const result = await tipService.processTip(
        interaction.client,
        guildId,
        fanId,
        fanName,
        amount
      );

      const embed = createSuccessEmbed(
        'Tip Sent!',
        `You've successfully sent ${formatCurrency(amount)} to the creator!${
          result.announcementPosted ? '\n\nYour tip has been announced in the creator\'s announcement channel!' : ''
        }`
      );

      await interaction.editReply({ embeds: [embed] });
    } catch (error) {
      console.error('Error processing tip:', error);
      await interaction.editReply({
        embeds: [createErrorEmbed('Tip Failed', error.message)],
      });
    }
  },
};
