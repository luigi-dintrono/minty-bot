export class CreatorConfig {
  constructor(data = {}) {
    this.guildId = data.guildId || '';

    // MintStars identity – prefer explicit mintstarsCreatorId; only fall back to
    // the legacy mintsarsUserId when mintstarsCreatorId is truly absent.
    this.mintstarsCreatorId =
      ('mintstarsCreatorId' in data ? data.mintstarsCreatorId : null)
      ?? data.mintsarsUserId
      ?? '';
    this.mintstarsUsername = data.mintstarsUsername || '';
    this.mintstarsDisplayName = data.mintstarsDisplayName || '';
    this.mintstarsAvatarUrl = data.mintstarsAvatarUrl || '';
    this.mintstarsVerified = data.mintstarsVerified ?? false;

    // Stored creator API token (used for webhook registration and API calls on behalf of creator)
    this.mintstarsApiToken = data.mintstarsApiToken || '';

    // Webhook tracking
    this.webhookId = data.webhookId || '';
    this.webhookSecret = data.webhookSecret || '';

    // Links
    this.tipLink = data.tipLink || '';
    this.creatorPageLink = data.creatorPageLink || '';

    // Announcement settings
    this.announcementChannelId = data.announcementChannelId || '';
    this.announcementSettings = {
      allPosts: data.announcementSettings?.allPosts ?? true,
      limitedEdition: data.announcementSettings?.limitedEdition ?? true,
      videos: data.announcementSettings?.videos ?? true,
      photos: data.announcementSettings?.photos ?? true,
      tips: data.announcementSettings?.tips ?? true,
    };

    // Tip filtering
    this.minTipThreshold = data.minTipThreshold ?? 0;

    // Booking
    this.bookingEnabled = data.bookingEnabled ?? false;
    this.availability = data.availability || [];

    // Custom templates
    this.tipMessageTemplate = data.tipMessageTemplate || '';

    // Tracking
    this.linkedAt = data.linkedAt || null;
    this.linkedBy = data.linkedBy || '';

    // Backwards-compat alias used by older code paths
    this.mintsarsUserId = this.mintstarsCreatorId;
  }
}
