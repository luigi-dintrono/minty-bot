export class CreatorConfig {
  constructor(data = {}) {
    this.guildId = data.guildId || '';
    this.mintsarsUserId = data.mintsarsUserId || '';
    this.tipLink = data.tipLink || '';
    this.creatorPageLink = data.creatorPageLink || '';
    this.announcementChannelId = data.announcementChannelId || '';
    this.announcementSettings = {
      allPosts: data.announcementSettings?.allPosts ?? true,
      limitedEdition: data.announcementSettings?.limitedEdition ?? true,
      videos: data.announcementSettings?.videos ?? true,
      photos: data.announcementSettings?.photos ?? true,
      tips: data.announcementSettings?.tips ?? true,
    };
    this.bookingEnabled = data.bookingEnabled ?? false;
    this.availability = data.availability || [];
    this.tipMessageTemplate = data.tipMessageTemplate || 'Thank you for the tip of ${amount}!';
  }
}
