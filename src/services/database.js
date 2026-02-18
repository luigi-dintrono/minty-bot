import { CreatorConfig } from '../models/creator-config.js';
import { CustomCommand } from '../models/custom-command.js';
import { Booking } from '../models/booking.js';
import { Tip } from '../models/tip.js';

/**
 * Mocked database service using in-memory storage
 * This can be easily swapped for a real database implementation
 */
class Database {
  constructor() {
    // In-memory storage
    this.creators = new Map(); // guildId -> CreatorConfig
    this.customCommands = new Map(); // guildId -> Map<commandName, CustomCommand>
    this.bookings = new Map(); // guildId -> Array<Booking>
    this.tips = new Map(); // guildId -> Array<Tip>
  }

  // Creator Config Methods
  getCreatorConfig(guildId) {
    return this.creators.get(guildId) || null;
  }

  saveCreatorConfig(guildId, config) {
    if (!(config instanceof CreatorConfig)) {
      config = new CreatorConfig({ ...config, guildId });
    }
    this.creators.set(guildId, config);
    return config;
  }

  deleteCreatorConfig(guildId) {
    return this.creators.delete(guildId);
  }

  // Custom Command Methods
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

  // Booking Methods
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
    if (filters.fanId) {
      filtered = filtered.filter(b => b.fanId === filters.fanId);
    }
    if (filters.date) {
      filtered = filtered.filter(b => b.date === filters.date);
    }
    if (filters.status) {
      filtered = filtered.filter(b => b.status === filters.status);
    }
    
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

  // Tip Methods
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
    if (filters.creatorId) {
      filtered = filtered.filter(t => t.creatorId === filters.creatorId);
    }
    if (filters.fanId) {
      filtered = filtered.filter(t => t.fanId === filters.fanId);
    }
    
    return filtered;
  }

  // Utility Methods
  clearGuildData(guildId) {
    this.creators.delete(guildId);
    this.customCommands.delete(guildId);
    this.bookings.delete(guildId);
    this.tips.delete(guildId);
  }
}

// Export singleton instance
export const database = new Database();
