/**
 * Mocked Mintsars API client
 * This can be easily swapped for a real API implementation
 */
class MintsarsAPI {
  constructor() {
    // Mock data storage
    this.mockUsers = new Map();
    this.mockTransactions = new Map();
    this.transactionCounter = 1;
    
    // Initialize with some mock data
    this.initializeMockData();
  }

  initializeMockData() {
    // Mock user profiles
    this.mockUsers.set('user123', {
      id: 'user123',
      username: 'MockCreator',
      displayName: 'Mock Creator',
      avatar: 'https://via.placeholder.com/150',
      verified: true,
    });
  }

  /**
   * Authenticate user and return profile
   * @param {string} token - Authentication token
   * @returns {Promise<Object>} User profile
   */
  async authenticateUser(token) {
    // Simulate API delay
    await this.delay(500);
    
    // Mock authentication - in real implementation, validate token with Mintsars API
    if (!token || token === 'invalid') {
      throw new Error('Invalid authentication token');
    }
    
    // Return mock user profile
    // In real implementation, this would call: GET /api/users/me
    const userId = token.startsWith('user_') ? token.replace('user_', '') : 'user123';
    const user = this.mockUsers.get(userId) || {
      id: userId,
      username: `Creator${userId}`,
      displayName: `Creator ${userId}`,
      avatar: 'https://via.placeholder.com/150',
      verified: false,
    };
    
    return {
      success: true,
      user,
    };
  }

  /**
   * Process a tip payment
   * @param {string} creatorId - Mintsars creator ID
   * @param {number} amount - Tip amount
   * @param {string} fanId - Discord user ID of the fan
   * @returns {Promise<Object>} Transaction result
   */
  async processTip(creatorId, amount, fanId) {
    // Simulate API delay
    await this.delay(800);
    
    // Validate inputs
    if (!creatorId || !amount || amount <= 0) {
      throw new Error('Invalid tip parameters');
    }
    
    // Mock tip processing - in real implementation, this would call: POST /api/tips
    const transactionId = `txn_${Date.now()}_${this.transactionCounter++}`;
    
    const transaction = {
      id: transactionId,
      creatorId,
      fanId,
      amount,
      status: 'completed',
      timestamp: new Date().toISOString(),
      currency: 'USD',
    };
    
    this.mockTransactions.set(transactionId, transaction);
    
    return {
      success: true,
      transaction,
    };
  }

  /**
   * Get creator profile
   * @param {string} creatorId - Mintsars creator ID
   * @returns {Promise<Object>} Creator profile
   */
  async getCreatorProfile(creatorId) {
    // Simulate API delay
    await this.delay(300);
    
    if (!creatorId) {
      throw new Error('Creator ID is required');
    }
    
    // Mock creator profile - in real implementation, this would call: GET /api/creators/{id}
    const user = this.mockUsers.get(creatorId) || {
      id: creatorId,
      username: `Creator${creatorId}`,
      displayName: `Creator ${creatorId}`,
      avatar: 'https://via.placeholder.com/150',
      verified: false,
      pageUrl: `https://mintsars.com/creators/${creatorId}`,
    };
    
    return {
      success: true,
      creator: user,
    };
  }

  /**
   * Register webhook for content notifications
   * @param {string} creatorId - Mintsars creator ID
   * @param {string} webhookUrl - Webhook URL to receive notifications
   * @returns {Promise<Object>} Registration result
   */
  async registerWebhook(creatorId, webhookUrl) {
    // Simulate API delay
    await this.delay(500);
    
    if (!creatorId || !webhookUrl) {
      throw new Error('Creator ID and webhook URL are required');
    }
    
    // Mock webhook registration - in real implementation, this would call: POST /api/webhooks
    return {
      success: true,
      webhookId: `wh_${Date.now()}`,
      creatorId,
      webhookUrl,
      registeredAt: new Date().toISOString(),
    };
  }

  /**
   * Helper method to simulate API delay
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Export singleton instance
export const mintsarsAPI = new MintsarsAPI();
