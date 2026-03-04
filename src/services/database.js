import { CreatorConfig } from '../models/creator-config.js';
import { CustomCommand } from '../models/custom-command.js';
import { Booking } from '../models/booking.js';
import { Tip } from '../models/tip.js';

/**
 * In-memory database service.
 * Can be swapped for a persistent store (PostgreSQL, MongoDB, etc.) in production.
 */
class Database {
  constructor() {
    this.creators = new Map();        // guildId → CreatorConfig
    this.creatorIndex = new Map();    // mintstarsCreatorId → Set<guildId>
    this.customCommands = new Map();  // guildId → Map<commandName, CustomCommand>
    this.bookings = new Map();        // guildId → Booking[]
    this.tips = new Map();            // guildId → Tip[]
  }

  // ---------------------------------------------------------------------------
  // Creator Config
  // ---------------------------------------------------------------------------

  getCreatorConfig(guildId) {
    return this.creators.get(guildId) || null;
  }

  saveCreatorConfig(guildId, config) {
    if (!(config instanceof CreatorConfig)) {
      config = new CreatorConfig({ ...config, guildId });
    }

    // Remove old reverse-index entry if creator ID changed
    const old = this.creators.get(guildId);
    if (old?.mintstarsCreatorId && old.mintstarsCreatorId !== config.mintstarsCreatorId) {
      const set = this.creatorIndex.get(old.mintstarsCreatorId);
      if (set) {
        set.delete(guildId);
        if (set.size === 0) this.creatorIndex.delete(old.mintstarsCreatorId);
      }
    }

    this.creators.set(guildId, config);

    // Update reverse index
    if (config.mintstarsCreatorId) {
      if (!this.creatorIndex.has(config.mintstarsCreatorId)) {
        this.creatorIndex.set(config.mintstarsCreatorId, new Set());
      }
      this.creatorIndex.get(config.mintstarsCreatorId).add(guildId);
    }

    return config;
  }

  deleteCreatorConfig(guildId) {
    const old = this.creators.get(guildId);
    if (old?.mintstarsCreatorId) {
      const set = this.creatorIndex.get(old.mintstarsCreatorId);
      if (set) {
        set.delete(guildId);
        if (set.size === 0) this.creatorIndex.delete(old.mintstarsCreatorId);
      }
    }
    return this.creators.delete(guildId);
  }

  /**
   * Look up all guild IDs linked to a given MintStars creator ID.
   * Returns an array so we can support one creator across multiple servers.
   */
  getGuildsByCreatorId(mintstarsCreatorId) {
    const set = this.creatorIndex.get(mintstarsCreatorId);
    return set ? Array.from(set) : [];
  }

  // ---------------------------------------------------------------------------
  // Custom Commands
  // ---------------------------------------------------------------------------

  getCustomCommand(guildId, commandName) {
    const commands = this.customCommands.get(guildId);
    if (!commands) return null;
    return commands.get(commandName) || null;
  }

  getAllCustomCommands(guildId) {
    const commands = this.customCommands.get(guildId);
    if (!commands) return [];
    return Array.from(commands.values());
  }

  saveCustomCommand(guildId, command) {
    if (!(command instanceof CustomCommand)) {
      command = new CustomCommand({ ...command, guildId });
    }
    if (!this.customCommands.has(guildId)) {
      this.customCommands.set(guildId, new Map());
    }
    this.customCommands.get(guildId).set(command.commandName, command);
    return command;
  }

  deleteCustomCommand(guildId, commandName) {
    const commands = this.customCommands.get(guildId);
    if (!commands) return false;
    return commands.delete(commandName);
  }

  // ---------------------------------------------------------------------------
  // Bookings
  // ---------------------------------------------------------------------------

  createBooking(guildId, booking) {
    if (!(booking instanceof Booking)) {
      booking = new Booking({ ...booking, guildId });
    }
    if (!this.bookings.has(guildId)) {
      this.bookings.set(guildId, []);
    }
    this.bookings.get(guildId).push(booking);
    return booking;
  }

  getBookings(guildId, filters = {}) {
    const bookings = this.bookings.get(guildId) || [];
    let filtered = bookings;
    if (filters.fanId) filtered = filtered.filter(b => b.fanId === filters.fanId);
    if (filters.date) filtered = filtered.filter(b => b.date === filters.date);
    if (filters.status) filtered = filtered.filter(b => b.status === filters.status);
    return filtered;
  }

  getBookingByDateTime(guildId, date, time) {
    const bookings = this.getBookings(guildId, { date, status: 'confirmed' });
    return bookings.find(b => b.time === time) || null;
  }

  cancelBooking(guildId, date, time) {
    const booking = this.getBookingByDateTime(guildId, date, time);
    if (booking) {
      booking.status = 'cancelled';
      return true;
    }
    return false;
  }

  // ---------------------------------------------------------------------------
  // Tips
  // ---------------------------------------------------------------------------

  createTip(guildId, tip) {
    if (!(tip instanceof Tip)) {
      tip = new Tip({ ...tip, guildId });
    }
    if (!this.tips.has(guildId)) {
      this.tips.set(guildId, []);
    }
    this.tips.get(guildId).push(tip);
    return tip;
  }

  getTips(guildId, filters = {}) {
    const tips = this.tips.get(guildId) || [];
    let filtered = tips;
    if (filters.creatorId) filtered = filtered.filter(t => t.creatorId === filters.creatorId);
    if (filters.fanId) filtered = filtered.filter(t => t.fanId === filters.fanId);
    return filtered;
  }

  // ---------------------------------------------------------------------------
  // Utility
  // ---------------------------------------------------------------------------

  clearGuildData(guildId) {
    this.deleteCreatorConfig(guildId);
    this.customCommands.delete(guildId);
    this.bookings.delete(guildId);
    this.tips.delete(guildId);
  }
}

export const database = new Database();
