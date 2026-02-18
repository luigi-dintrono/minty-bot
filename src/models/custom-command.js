export class CustomCommand {
  constructor(data = {}) {
    this.guildId = data.guildId || '';
    this.commandName = data.commandName || '';
    this.type = data.type || 'easter_egg'; // 'tip_link' | 'creator_link' | 'booking' | 'easter_egg'
    this.response = data.response || '';
    this.isActive = data.isActive !== undefined ? data.isActive : true;
  }
}
