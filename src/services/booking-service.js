import { database } from './database.js';
import { configService } from './config-service.js';
import { validateDate, validateTime } from '../utils/validators.js';
import { Booking } from '../models/booking.js';

/**
 * Booking service for managing availability and bookings
 */
class BookingService {
  /**
   * Check if booking is available for a date and time
   */
  isSlotAvailable(guildId, date, time) {
    // Check if booking is enabled
    if (!configService.isBookingEnabled(guildId)) {
      return false;
    }

    // Check if slot exists in availability
    const availability = configService.getAvailability(guildId);
    const dateObj = new Date(date);
    const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
    
    const dayAvailability = availability.find(a => 
      a.day.toLowerCase() === dayName
    );
    
    if (!dayAvailability) {
      return false;
    }

    // Check if time slot exists
    const timeSlot = dayAvailability.timeSlots.find(ts => ts === time);
    if (!timeSlot) {
      return false;
    }

    // Check if slot is already booked
    const existingBooking = database.getBookingByDateTime(guildId, date, time);
    if (existingBooking && existingBooking.status === 'confirmed') {
      return false;
    }

    return true;
  }

  /**
   * Create a booking
   */
  createBooking(guildId, fanId, date, time) {
    // Validate inputs
    const dateValidation = validateDate(date);
    if (!dateValidation.valid) {
      throw new Error(dateValidation.error);
    }

    const timeValidation = validateTime(time);
    if (!timeValidation.valid) {
      throw new Error(timeValidation.error);
    }

    const validatedDate = dateValidation.date;
    const validatedTime = timeValidation.time;

    // Check if slot is available
    if (!this.isSlotAvailable(guildId, validatedDate, validatedTime)) {
      throw new Error('This time slot is not available');
    }

    // Create booking
    const booking = new Booking({
      guildId,
      fanId,
      date: validatedDate,
      time: validatedTime,
      status: 'confirmed',
    });

    return database.createBooking(guildId, booking);
  }

  /**
   * Get bookings for a guild
   */
  getBookings(guildId, filters = {}) {
    return database.getBookings(guildId, filters);
  }

  /**
   * Get bookings for a specific fan
   */
  getFanBookings(guildId, fanId) {
    return database.getBookings(guildId, { fanId, status: 'confirmed' });
  }

  /**
   * Cancel a booking
   */
  cancelBooking(guildId, date, time) {
    return database.cancelBooking(guildId, date, time);
  }

  /**
   * Get available time slots for a date
   */
  getAvailableSlots(guildId, date) {
    if (!configService.isBookingEnabled(guildId)) {
      return [];
    }

    const availability = configService.getAvailability(guildId);
    const dateObj = new Date(date);
    const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
    
    const dayAvailability = availability.find(a => 
      a.day.toLowerCase() === dayName
    );
    
    if (!dayAvailability) {
      return [];
    }

    // Filter out booked slots
    const bookedSlots = database.getBookings(guildId, { 
      date, 
      status: 'confirmed' 
    }).map(b => b.time);

    return dayAvailability.timeSlots.filter(slot => !bookedSlots.includes(slot));
  }

  /**
   * Format availability for display
   */
  formatAvailability(guildId) {
    const availability = configService.getAvailability(guildId);
    
    if (!availability || availability.length === 0) {
      return 'No availability set';
    }

    return availability.map(day => {
      const slots = day.timeSlots.join(', ');
      return `**${day.day}**: ${slots || 'No slots'}`;
    }).join('\n');
  }
}

export const bookingService = new BookingService();
