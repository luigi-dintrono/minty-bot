import { SlashCommandBuilder } from 'discord.js';
import { bookingService } from '../services/booking-service.js';
import { configService } from '../services/config-service.js';
import { createSuccessEmbed, createErrorEmbed, createInfoEmbed, createBookingEmbed } from '../utils/formatters.js';
import { formatDate, formatTime } from '../utils/formatters.js';

export default {
  data: new SlashCommandBuilder()
    .setName('book')
    .setDescription('Book a session with the creator')
    .addSubcommand(subcommand =>
      subcommand
        .setName('schedule')
        .setDescription('Book a time slot')
        .addStringOption(option =>
          option
            .setName('date')
            .setDescription('Date (YYYY-MM-DD)')
            .setRequired(true)
        )
        .addStringOption(option =>
          option
            .setName('time')
            .setDescription('Time (HH:MM or HH:MM AM/PM)')
            .setRequired(true)
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('availability')
        .setDescription('View creator availability')
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('my-bookings')
        .setDescription('View your bookings')
    ),

  async execute(interaction) {
    const subcommand = interaction.options.getSubcommand();
    const guildId = interaction.guildId;
    const fanId = interaction.user.id;
    const fanName = interaction.user.displayName || interaction.user.username;

    try {
      switch (subcommand) {
        case 'schedule': {
          // Check if booking is enabled
          if (!configService.isBookingEnabled(guildId)) {
            await interaction.reply({
              embeds: [createErrorEmbed(
                'Booking Disabled',
                'The creator hasn\'t enabled booking yet.'
              )],
              ephemeral: true,
            });
            return;
          }

          const date = interaction.options.getString('date');
          const time = interaction.options.getString('time');

          await interaction.deferReply({ ephemeral: true });

          try {
            const booking = bookingService.createBooking(guildId, fanId, date, time);

            const embed = createBookingEmbed(fanName, booking.date, booking.time);
            embed.setDescription(`**${fanName}** has successfully booked a session!`);

            await interaction.editReply({ embeds: [embed] });
          } catch (error) {
            await interaction.editReply({
              embeds: [createErrorEmbed('Booking Failed', error.message)],
            });
          }
          break;
        }

        case 'availability': {
          if (!configService.isBookingEnabled(guildId)) {
            await interaction.reply({
              embeds: [createErrorEmbed(
                'Booking Disabled',
                'The creator hasn\'t enabled booking yet.'
              )],
              ephemeral: true,
            });
            return;
          }

          const availability = bookingService.formatAvailability(guildId);

          const embed = createInfoEmbed(
            '📅 Creator Availability',
            availability
          );

          await interaction.reply({ embeds: [embed], ephemeral: true });
          break;
        }

        case 'my-bookings': {
          const bookings = bookingService.getFanBookings(guildId, fanId);

          if (bookings.length === 0) {
            await interaction.reply({
              embeds: [createInfoEmbed('No Bookings', 'You don\'t have any confirmed bookings.')],
              ephemeral: true,
            });
            return;
          }

          const bookingsList = bookings.map(booking => 
            `**${formatDate(booking.date)}** at **${formatTime(booking.time)}**`
          ).join('\n');

          const embed = createInfoEmbed(
            '📅 Your Bookings',
            bookingsList
          );

          await interaction.reply({ embeds: [embed], ephemeral: true });
          break;
        }
      }
    } catch (error) {
      console.error('Error in book command:', error);
      await interaction.reply({
        embeds: [createErrorEmbed('Error', 'An error occurred while processing your request.')],
        ephemeral: true,
      });
    }
  },
};
