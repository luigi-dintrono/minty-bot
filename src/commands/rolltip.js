import { SlashCommandBuilder } from 'discord.js';
import { tipService } from '../services/tip-service.js';
import { createSuccessEmbed, createErrorEmbed, createInfoEmbed } from '../utils/formatters.js';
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
        .setMinValue(0.01)
    )
    .addNumberOption(option =>
      option
        .setName('max')
        .setDescription('Maximum tip amount (default: 100)')
        .setRequired(false)
        .setMaxValue(10000)
    ),

  async execute(interaction) {
    const min = interaction.options.getNumber('min') ?? 1;
    const max = interaction.options.getNumber('max') ?? 100;
    const guildId = interaction.guildId;
    const fanId = interaction.user.id;
    const fanName = interaction.user.displayName || interaction.user.username;

    // Validate min/max
    if (min > max) {
      await interaction.reply({
        embeds: [createErrorEmbed('Invalid Range', 'Minimum amount cannot be greater than maximum amount.')],
        ephemeral: true,
      });
      return;
    }

    await interaction.deferReply();

    // Roll the dice
    const rolledAmount = tipService.rollTipAmount(min, max);

    // Show the roll result
    const rollEmbed = createInfoEmbed(
      '🎲 Rolling the Dice...',
      `You rolled: **${formatCurrency(rolledAmount)}**!\n\nProcessing your tip...`
    );

    await interaction.editReply({ embeds: [rollEmbed] });

    // Process the tip
    try {
      const result = await tipService.processTip(
        interaction.client,
        guildId,
        fanId,
        fanName,
        rolledAmount
      );

      const embed = createSuccessEmbed(
        '🎲 Tip Rolled and Sent!',
        `You rolled **${formatCurrency(rolledAmount)}** and successfully sent it to the creator!${
          result.announcementPosted ? '\n\nYour tip has been announced!' : ''
        }`
      );

      await interaction.editReply({ embeds: [embed] });
    } catch (error) {
      console.error('Error processing rolltip:', error);
      await interaction.editReply({
        embeds: [createErrorEmbed('Tip Failed', `You rolled ${formatCurrency(rolledAmount)}, but the tip failed: ${error.message}`)],
      });
    }
  },
};
