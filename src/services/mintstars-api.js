import { BOT_CONFIG } from '../config/bot-config.js';

/**
 * MintStars API client – makes real HTTP calls to the MintStars platform.
 *
 * Expected MintStars API endpoints (adjust paths once official docs are available):
 *   POST /auth/validate          – validate a creator API token
 *   GET  /creators/:id           – fetch creator profile
 *   GET  /creators/:id/media     – list recent media
 *   POST /webhooks               – register a webhook for events
 *   DELETE /webhooks/:id         – unregister a webhook
 *   POST /tips/create-link       – generate a payment link for tipping
 */
class MintStarsAPI {
  constructor() {
    this.baseUrl = BOT_CONFIG.mintstars.apiBaseUrl;
    this.apiKey = BOT_CONFIG.mintstars.apiKey;
  }

  // ---------------------------------------------------------------------------
  // Internal helpers
  // ---------------------------------------------------------------------------

  /** Build default headers for API calls. */
  _headers(creatorToken) {
    const headers = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };
    if (this.apiKey) {
      headers['X-API-Key'] = this.apiKey;
    }
    if (creatorToken) {
      headers['Authorization'] = `Bearer ${creatorToken}`;
    }
    return headers;
  }

  /** Generic request wrapper with error handling. */
  async _request(method, path, { body, creatorToken, timeout = 15_000 } = {}) {
    const url = `${this.baseUrl}${path}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);

    try {
      const options = {
        method,
        headers: this._headers(creatorToken),
        signal: controller.signal,
      };

      if (body && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
        options.body = JSON.stringify(body);
      }

      const response = await fetch(url, options);

      if (!response.ok) {
        const errorBody = await response.text().catch(() => '');
        let parsed;
        try { parsed = JSON.parse(errorBody); } catch { parsed = null; }
        const message = parsed?.error || parsed?.message || `HTTP ${response.status}: ${response.statusText}`;
        const error = new Error(message);
        error.status = response.status;
        error.responseBody = parsed || errorBody;
        throw error;
      }

      const text = await response.text();
      return text ? JSON.parse(text) : {};
    } catch (err) {
      if (err.name === 'AbortError') {
        throw new Error(`MintStars API request timed out: ${method} ${path}`);
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  // ---------------------------------------------------------------------------
  // Authentication & Creator identity
  // ---------------------------------------------------------------------------

  /**
   * Validate a creator's API token and return their profile.
   * This confirms the creator owns the token and retrieves their identity.
   *
   * @param {string} creatorToken - Creator-issued API / OAuth token
   * @returns {Promise<{id: string, username: string, displayName: string, avatar: string, verified: boolean}>}
   */
  async validateCreatorToken(creatorToken) {
    if (!creatorToken) throw new Error('Creator token is required');

    const data = await this._request('POST', '/auth/validate', {
      creatorToken,
      body: {},
    });

    return {
      id: data.id || data.creator_id,
      username: data.username,
      displayName: data.display_name || data.displayName || data.username,
      avatar: data.avatar || data.avatar_url || null,
      verified: Boolean(data.verified),
      pageUrl: data.page_url || data.pageUrl || `https://mintstars.com/${data.username}`,
    };
  }

  /**
   * Fetch a creator's public profile by ID.
   *
   * @param {string} creatorId - MintStars creator ID
   * @returns {Promise<Object>} Creator profile
   */
  async getCreatorProfile(creatorId) {
    if (!creatorId) throw new Error('Creator ID is required');

    const data = await this._request('GET', `/creators/${encodeURIComponent(creatorId)}`);

    return {
      id: data.id || data.creator_id || creatorId,
      username: data.username,
      displayName: data.display_name || data.displayName || data.username,
      avatar: data.avatar || data.avatar_url || null,
      verified: Boolean(data.verified),
      pageUrl: data.page_url || data.pageUrl || `https://mintstars.com/${data.username}`,
      tipUrl: data.tip_url || data.tipUrl || null,
    };
  }

  // ---------------------------------------------------------------------------
  // Webhooks
  // ---------------------------------------------------------------------------

  /**
   * Register a webhook with MintStars to receive real-time events.
   *
   * @param {string} creatorToken - Creator API token
   * @param {string} webhookUrl   - URL to receive POST callbacks
   * @param {string[]} events     - Event types to subscribe to (e.g. ['tip.received', 'media.published'])
   * @returns {Promise<{webhookId: string, secret: string}>}
   */
  async registerWebhook(creatorToken, webhookUrl, events = ['tip.received', 'media.published']) {
    if (!webhookUrl) throw new Error('Webhook URL is required');

    const data = await this._request('POST', '/webhooks', {
      creatorToken,
      body: { url: webhookUrl, events },
    });

    return {
      webhookId: data.id || data.webhook_id,
      secret: data.secret || data.webhook_secret || '',
      events: data.events || events,
    };
  }

  /**
   * Unregister a previously registered webhook.
   *
   * @param {string} creatorToken - Creator API token
   * @param {string} webhookId    - Webhook ID to remove
   */
  async unregisterWebhook(creatorToken, webhookId) {
    if (!webhookId) throw new Error('Webhook ID is required');

    await this._request('DELETE', `/webhooks/${encodeURIComponent(webhookId)}`, {
      creatorToken,
    });

    return { success: true };
  }

  // ---------------------------------------------------------------------------
  // Tipping
  // ---------------------------------------------------------------------------

  /**
   * Request MintStars to generate a secure payment link for a tip.
   *
   * @param {string} creatorId  - MintStars creator ID
   * @param {number} amount     - Tip amount in USD
   * @param {Object} metadata   - Additional metadata (e.g. discordUserId, guildId)
   * @returns {Promise<{paymentUrl: string, transactionId: string, expiresAt: string}>}
   */
  async createTipPaymentLink(creatorId, amount, metadata = {}) {
    if (!creatorId) throw new Error('Creator ID is required');
    if (!amount || amount <= 0) throw new Error('Amount must be positive');

    const data = await this._request('POST', '/tips/create-link', {
      body: {
        creator_id: creatorId,
        amount,
        currency: 'USD',
        metadata,
      },
    });

    return {
      paymentUrl: data.payment_url || data.paymentUrl || data.url,
      transactionId: data.transaction_id || data.transactionId || null,
      expiresAt: data.expires_at || data.expiresAt || null,
    };
  }

  // ---------------------------------------------------------------------------
  // Media / content
  // ---------------------------------------------------------------------------

  /**
   * Fetch recent media posts for a creator.
   *
   * @param {string} creatorId - MintStars creator ID
   * @param {number} limit     - Max items to return
   * @returns {Promise<Array<{id: string, title: string, type: string, url: string, publishedAt: string}>>}
   */
  async getRecentMedia(creatorId, limit = 10) {
    if (!creatorId) throw new Error('Creator ID is required');

    const data = await this._request('GET', `/creators/${encodeURIComponent(creatorId)}/media?limit=${limit}`);

    const items = data.items || data.media || data;
    if (!Array.isArray(items)) return [];

    return items.map(item => ({
      id: item.id || item.media_id,
      title: item.title || 'Untitled',
      type: item.type || item.content_type || 'post',
      url: item.url || item.content_url,
      thumbnailUrl: item.thumbnail_url || item.thumbnailUrl || null,
      publishedAt: item.published_at || item.publishedAt || item.created_at,
    }));
  }
}

export const mintstarsAPI = new MintStarsAPI();
