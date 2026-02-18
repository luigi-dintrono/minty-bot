import { REST, Routes, SlashCommandBuilder } from 'discord.js';
import { BOT_CONFIG } from '../config/bot-config.js';

const rest = new REST().setToken(BOT_CONFIG.token);

/**
 * Register a custom command with Discord
 * @param {string} commandName - Name of the command
 * @param {string} description - Description of the command
 * @param {string} guildId - Guild ID for guild-specific registration (optional, for instant availability)
 */
export async function registerCustomCommand(commandName, description = 'Custom command', guildId = null) {
  try {
    const commandData = new SlashCommandBuilder()
      .setName(commandName)
      .setDescription(description)
      .toJSON();

    // Register as guild command for instant availability, or globally if no guildId
    if (guildId) {
      await rest.post(
        Routes.applicationGuildCommands(BOT_CONFIG.clientId, guildId),
        { body: commandData }
      );
      console.log(`Registered custom command: /${commandName} (guild: ${guildId})`);
    } else {
      await rest.post(
        Routes.applicationCommands(BOT_CONFIG.clientId),
        { body: commandData }
      );
      console.log(`Registered custom command: /${commandName} (global)`);
    }

    return true;
  } catch (error) {
    console.error(`Error registering custom command ${commandName}:`, error);
    return false;
  }
}

/**
 * Unregister a custom command from Discord
 * @param {string} commandId - Command ID to delete
 * @param {string} guildId - Guild ID if it's a guild command (optional)
 */
export async function unregisterCustomCommand(commandId, guildId = null) {
  try {
    if (guildId) {
      await rest.delete(
        Routes.applicationGuildCommand(BOT_CONFIG.clientId, guildId, commandId)
      );
    } else {
      await rest.delete(
        Routes.applicationCommand(BOT_CONFIG.clientId, commandId)
      );
    }
    console.log(`Unregistered custom command: ${commandId}`);
    return true;
  } catch (error) {
    console.error(`Error unregistering custom command ${commandId}:`, error);
    return false;
  }
}

/**
 * Get all registered commands from Discord
 * @param {string} guildId - Guild ID to get guild commands (optional)
 */
export async function getRegisteredCommands(guildId = null) {
  try {
    if (guildId) {
      const commands = await rest.get(
        Routes.applicationGuildCommands(BOT_CONFIG.clientId, guildId)
      );
      return commands;
    } else {
      const commands = await rest.get(
        Routes.applicationCommands(BOT_CONFIG.clientId)
      );
      return commands;
    }
  } catch (error) {
    console.error('Error fetching registered commands:', error);
    return [];
  }
}
