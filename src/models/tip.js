export class Tip {
  constructor(data = {}) {
    this.guildId = data.guildId || '';
    this.creatorId = data.creatorId || '';
    this.fanId = data.fanId || '';
    this.amount = data.amount || 0;
    this.transactionId = data.transactionId || '';
    this.timestamp = data.timestamp || new Date();
    this.messageId = data.messageId || null;
  }
}
