/**
 * Message template utilities
 */

/**
 * Replace template variables in a string
 * @param {string} template - Template string with ${variable} placeholders
 * @param {Object} variables - Object with variable values
 * @returns {string} - Rendered template
 */
export function renderTemplate(template, variables = {}) {
  if (!template || typeof template !== 'string') {
    return '';
  }
  
  return template.replace(/\${(\w+)}/g, (match, key) => {
    return variables[key] !== undefined ? String(variables[key]) : match;
  });
}

/**
 * Get default tip message template
 */
export function getDefaultTipTemplate() {
  return 'Thank you ${fan} for the tip of ${amount}! 🎉';
}

/**
 * Get default content announcement template
 */
export function getDefaultContentTemplate(contentType) {
  const templates = {
    video: '🎥 New video uploaded! Check it out: ${url}',
    photo: '📸 New photo posted! Check it out: ${url}',
    post: '📝 New post! Check it out: ${url}',
    limitedEdition: '⭐ Limited edition content available! Check it out: ${url}',
    tip: '💰 ${fan} just tipped ${amount}!',
  };
  
  return templates[contentType] || templates.post;
}

/**
 * Format tip announcement message
 */
export function formatTipAnnouncement(template, fan, amount) {
  const formattedAmount = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
  
  return renderTemplate(template, {
    fan: `<@${fan}>`,
    amount: formattedAmount,
  });
}

/**
 * Format content announcement message
 */
export function formatContentAnnouncement(template, contentType, url, creatorName) {
  return renderTemplate(template, {
    contentType,
    url,
    creatorName,
  });
}
