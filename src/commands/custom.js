import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { database } from '../services/database.js';
import { configService } from '../services/config-service.js';
import { validateCommandName } from '../utils/validators.js';
import { createSuccessEmbed, createErrorEmbed, createInfoEmbed } from '../utils/formatters.js';
import { registerCustomCommand, getRegisteredCommands, unregisterCustomCommand } from '../utils/command-registry.js';

export default {
  data: new SlashCommandBuilder()
    .setName('custom')
    .setDescription('Manage custom commands')
    .addSubcommand(subcommand =>
      subcommand
        .setName('create')
        .setDescription('Create a custom command')
        .addStringOption(option =>
          option
            .setName('name')
            .setDescription('Command name (lowercase, alphanumeric, 1-32 chars)')
            .setRequired(true)
        )
        .addStringOption(option =>
          option
            .setName('type')
            .setDescription('Command type')
            .setRequired(true)
            .addChoices(
              { name: 'Tip Link', value: 'tip_link' },
              { name: 'Creator Link', value: 'creator_link' },
              { name: 'Booking', value: 'booking' },
              { name: 'Easter Egg', value: 'easter_egg' }
            )
        )
        .addStringOption(option =>
          option
            .setName('response')
            .setDescription('Response message or link')
            .setRequired(true)
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('list')
        .setDescription('List all custom commands')
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('delete')
        .setDescription('Delete a custom command')
        .addStringOption(option =>
          option
            .setName('name')
            .setDescription('Command name to delete')
            .setRequired(true)
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('toggle')
        .setDescription('Enable or disable a custom command')
        .addStringOption(option =>
          option
            .setName('name')
            .setDescription('Command name')
            .setRequired(true)
        )
        .addBooleanOption(option =>
          option
            .setName('enabled')
            .setDescription('Enable or disable')
            .setRequired(true)
        )
    ),

  async execute(interaction) {
    const subcommand = interaction.options.getSubcommand();
    const guildId = interaction.guildId;

    // Check if creator is configured
    if (!configService.isConfigured(guildId)) {
      await interaction.reply({
        embeds: [createErrorEmbed(
          'Not Configured',
          'You must set up your creator configuration first using `/setup`.'
        )],
        ephemeral: true,
      });
      return;
    }

    try {
      switch (subcommand) {
        case 'create': {
          const name = interaction.options.getString('name').toLowerCase();
          const type = interaction.options.getString('type');
          const response = interaction.options.getString('response');

          // Validate command name
          const validation = validateCommandName(name);
          if (!validation.valid) {
            await interaction.reply({
              embeds: [createErrorEmbed('Invalid Command Name', validation.error)],
              ephemeral: true,
            });
            return;
          }

          // Check if command already exists
          const existing = database.getCustomCommand(guildId, name);
          if (existing) {
            await interaction.reply({
              embeds: [createErrorEmbed('Command Exists', `A command named \`${name}\` already exists. Use \`/custom delete ${name}\` to remove it first.`)],
              ephemeral: true,
            });
            return;
          }

          // Handle special types
          let finalResponse = response;
          if (type === 'tip_link') {
            const tipLink = configService.getTipLink(guildId);
            if (!tipLink) {
              await interaction.reply({
                embeds: [createErrorEmbed('No Tip Link', 'You must set up your tip link first using `/setup tip-link`.')],
                ephemeral: true,
              });
              return;
            }
            finalResponse = tipLink;
          } else if (type === 'creator_link') {
            const creatorLink = configService.getCreatorPageLink(guildId);
            if (!creatorLink) {
              await interaction.reply({
                embeds: [createErrorEmbed('No Creator Link', 'You must set up your creator page link first using `/setup creator-link`.')],
                ephemeral: true,
              });
              return;
            }
            finalResponse = creatorLink;
          }

          // Create command in database
          database.saveCustomCommand(guildId, {
            commandName: name,
            type,
            response: finalResponse,
            isActive: true,
          });

          // Register command with Discord
          await interaction.deferReply({ ephemeral: true });
          
          const registered = await registerCustomCommand(
            name, 
            `Custom ${type.replace('_', ' ')} command`,
            guildId // Pass guildId for instant guild command registration
          );
          
          if (registered) {
            await interaction.editReply({
              embeds: [createSuccessEmbed(
                'Command Created',
                `Custom command \`/${name}\` has been created and registered!\n\nType: ${type}\nResponse: ${finalResponse.substring(0, 100)}${finalResponse.length > 100 ? '...' : ''}\n\nYou can now use \`/${name}\` in Discord!`
              )],
            });
          } else {
            await interaction.editReply({
              embeds: [createErrorEmbed(
                'Command Created (Registration Failed)',
                `Command saved but failed to register with Discord. It may take a few minutes to appear. Try using \`/${name}\` in a moment.`
              )],
            });
          }
          break;
        }

        case 'list': {
          const commands = database.getAllCustomCommands(guildId);

          if (commands.length === 0) {
            await interaction.reply({
              embeds: [createInfoEmbed('No Custom Commands', 'You haven\'t created any custom commands yet. Use `/custom create` to create one.')],
              ephemeral: true,
            });
            return;
          }

          const commandsList = commands.map(cmd => {
            const status = cmd.isActive ? '✅' : '❌';
            return `${status} \`${cmd.commandName}\` - ${cmd.type}${cmd.isActive ? '' : ' (disabled)'}`;
          }).join('\n');

          const embed = new EmbedBuilder()
            .setColor(0x5865F2)
            .setTitle('Custom Commands')
            .setDescription(commandsList)
            .setTimestamp();

          await interaction.reply({ embeds: [embed], ephemeral: true });
          break;
        }

        case 'delete': {
          const name = interaction.options.getString('name').toLowerCase();

          const command = database.getCustomCommand(guildId, name);
          if (!command) {
            await interaction.reply({
              embeds: [createErrorEmbed('Command Not Found', `No command named \`${name}\` exists.`)],
              ephemeral: true,
            });
            return;
          }

          await interaction.deferReply({ ephemeral: true });

          // Try to find and delete the command from Discord
          try {
            const registeredCommands = await getRegisteredCommands(guildId);
            const discordCommand = registeredCommands.find(cmd => cmd.name === name);
            if (discordCommand) {
              await unregisterCustomCommand(discordCommand.id, guildId);
            }
          } catch (error) {
            console.error('Error unregistering command from Discord:', error);
          }

          // Delete from database
          database.deleteCustomCommand(guildId, name);

          await interaction.editReply({
            embeds: [createSuccessEmbed('Command Deleted', `Command \`/${name}\` has been deleted from both the database and Discord.`)],
          });
          break;
        }

        case 'toggle': {
          const name = interaction.options.getString('name').toLowerCase();
          const enabled = interaction.options.getBoolean('enabled');

          const command = database.getCustomCommand(guildId, name);
          if (!command) {
            await interaction.reply({
              embeds: [createErrorEmbed('Command Not Found', `No command named \`${name}\` exists.`)],
              ephemeral: true,
            });
            return;
          }

          command.isActive = enabled;
          database.saveCustomCommand(guildId, command);

          await interaction.reply({
            embeds: [createSuccessEmbed(
              'Command Updated',
              `Command \`${name}\` has been ${enabled ? 'enabled' : 'disabled'}.`
            )],
            ephemeral: true,
          });
          break;
        }
      }
    } catch (error) {
      console.error('Error in custom command:', error);
      await interaction.reply({
        embeds: [createErrorEmbed('Error', 'An error occurred while processing your request.')],
        ephemeral: true,
      });
    }
  },
};
