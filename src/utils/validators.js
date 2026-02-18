/**
 * Input validation utilities
 */

export function validateAmount(amount) {
  if (typeof amount !== 'number' && typeof amount !== 'string') {
    return { valid: false, error: 'Amount must be a number' };
  }
  
  const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  
  if (isNaN(numAmount)) {
    return { valid: false, error: 'Amount must be a valid number' };
  }
  
  if (numAmount <= 0) {
    return { valid: false, error: 'Amount must be greater than 0' };
  }
  
  if (numAmount > 10000) {
    return { valid: false, error: 'Amount cannot exceed $10,000' };
  }
  
  return { valid: true, amount: numAmount };
}

export function validateDate(dateString) {
  if (!dateString || typeof dateString !== 'string') {
    return { valid: false, error: 'Date is required' };
  }
  
  // Accept formats: YYYY-MM-DD, MM/DD/YYYY, etc.
  const date = new Date(dateString);
  
  if (isNaN(date.getTime())) {
    return { valid: false, error: 'Invalid date format' };
  }
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  if (date < today) {
    return { valid: false, error: 'Date cannot be in the past' };
  }
  
  return { valid: true, date: date.toISOString().split('T')[0] };
}

export function validateTime(timeString) {
  if (!timeString || typeof timeString !== 'string') {
    return { valid: false, error: 'Time is required' };
  }
  
  // Accept formats: HH:MM, HH:MM AM/PM
  const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
  const time12Regex = /^(0?[1-9]|1[0-2]):[0-5][0-9]\s?(AM|PM)$/i;
  
  if (!timeRegex.test(timeString) && !time12Regex.test(timeString)) {
    return { valid: false, error: 'Invalid time format. Use HH:MM or HH:MM AM/PM' };
  }
  
  return { valid: true, time: timeString };
}

export function validateUrl(url) {
  if (!url || typeof url !== 'string') {
    return { valid: false, error: 'URL is required' };
  }
  
  try {
    new URL(url);
    return { valid: true };
  } catch {
    return { valid: false, error: 'Invalid URL format' };
  }
}

export function validateCommandName(commandName) {
  if (!commandName || typeof commandName !== 'string') {
    return { valid: false, error: 'Command name is required' };
  }
  
  // Discord command names must be lowercase, alphanumeric, and 1-32 characters
  const commandRegex = /^[a-z0-9]{1,32}$/;
  
  if (!commandRegex.test(commandName)) {
    return { valid: false, error: 'Command name must be lowercase, alphanumeric, and 1-32 characters' };
  }
  
  // Reserved command names
  const reserved = ['setup', 'tip', 'rolltip', 'mintsars', 'book', 'custom'];
  if (reserved.includes(commandName.toLowerCase())) {
    return { valid: false, error: 'Command name is reserved' };
  }
  
  return { valid: true };
}
