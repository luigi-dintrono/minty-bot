export class Booking {
  constructor(data = {}) {
    this.guildId = data.guildId || '';
    this.fanId = data.fanId || '';
    this.date = data.date || '';
    this.time = data.time || '';
    this.status = data.status || 'confirmed'; // 'confirmed' | 'cancelled'
    this.createdAt = data.createdAt || new Date();
  }
}
