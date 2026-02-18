import { Events, InteractionType } from 'discord.js';
import { database } from '../services/database.js';
import { configService } from '../services/config-service.js';

export default {
  name: Events.InteractionCreate,
  async execute(interaction) {
    // Handle slash commands
    if (interaction.type === InteractionType.ApplicationCommand) {
      // Check for custom commands first
      const customCommand = database.getCustomCommand(interaction.guildId, interaction.commandName);
      if (customCommand && customCommand.isActive) {
        try {
          // Handle custom command based on type
          if (customCommand.type === 'tip_link') {
            const tipLink = configService.getTipLink(interaction.guildId) || customCommand.response;
            await interaction.reply({ content: `Tip link: ${tipLink}`, ephemeral: true });
          } else if (customCommand.type === 'creator_link') {
            const creatorLink = configService.getCreatorPageLink(interaction.guildId) || customCommand.response;
            await interaction.reply({ content: `Creator page: ${creatorLink}`, ephemeral: true });
          } else if (customCommand.type === 'booking') {
            await interaction.reply({ content: customCommand.response, ephemeral: true });
          } else {
            // easter_egg or other types
            await interaction.reply({ content: customCommand.response, ephemeral: false });
          }
        } catch (error) {
          console.error(`Error executing custom command ${interaction.commandName}:`, error);
          await interaction.reply({ content: 'There was an error executing this custom command!', ephemeral: true });
        }
        return;
      }

      // Handle built-in commands
      const command = interaction.client.commands.get(interaction.commandName);
      
      if (!command) {
        console.error(`No command matching ${interaction.commandName} was found.`);
        return;
      }

      try {
        await command.execute(interaction);
      } catch (error) {
        console.error(`Error executing ${interaction.commandName}:`, error);
        
        const errorMessage = {
          content: 'There was an error while executing this command!',
          ephemeral: true,
        };

        if (interaction.replied || interaction.deferred) {
          await interaction.followUp(errorMessage);
        } else {
          await interaction.reply(errorMessage);
        }
      }
    }

    // Handle button interactions (for custom commands that might use buttons)
    if (interaction.type === InteractionType.MessageComponent) {
      // Check for custom command buttons
      const customCommand = database.getCustomCommand(interaction.guildId, interaction.customId);
      if (customCommand && customCommand.isActive) {
        // Handle custom command button
        await interaction.reply({ content: customCommand.response, ephemeral: true });
      }
    }
  },
};
