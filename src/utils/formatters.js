import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';

export function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

export function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function formatTime(timeString) {
  if (timeString.includes('AM') || timeString.includes('PM')) {
    return timeString;
  }
  const [hours, minutes] = timeString.split(':');
  const hour = parseInt(hours);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;
  return `${hour12}:${minutes} ${ampm}`;
}

// ---------------------------------------------------------------------------
// Embeds
// ---------------------------------------------------------------------------

export function createTipEmbed(tipperName, amount, creatorName) {
  return new EmbedBuilder()
    .setColor(0x00AE86)
    .setTitle('💰 Tip Received!')
    .setDescription(
      `**${tipperName}** just tipped **${formatCurrency(amount)}** to **${creatorName}**!`
    )
    .addFields(
      { name: 'Amount', value: formatCurrency(amount), inline: true },
      { name: 'Tipper', value: tipperName, inline: true },
      { name: 'Creator', value: creatorName, inline: true },
    )
    .setTimestamp()
    .setFooter({ text: 'MintStars' });
}

export function createBookingEmbed(fan, date, time) {
  return new EmbedBuilder()
    .setColor(0x5865F2)
    .setTitle('📅 Booking Confirmed')
    .setDescription(`**${fan}** has booked a session`)
    .addFields(
      { name: 'Date', value: formatDate(date), inline: true },
      { name: 'Time', value: formatTime(time), inline: true },
    )
    .setTimestamp()
    .setFooter({ text: 'MintStars' });
}

export function createContentAnnouncementEmbed(contentType, contentUrl, creatorName, mediaTitle) {
  const typeEmojis = {
    video: '🎥',
    photo: '📸',
    post: '📝',
    limitedEdition: '⭐',
  };

  const emoji = typeEmojis[contentType] || '📝';
  const typeName =
    contentType === 'limitedEdition'
      ? 'Limited Edition Content'
      : contentType.charAt(0).toUpperCase() + contentType.slice(1);

  const title = mediaTitle || `New ${typeName}`;

  return new EmbedBuilder()
    .setColor(0xFF6B6B)
    .setTitle(`${emoji} ${title}`)
    .setDescription(
      `**${creatorName}** just posted new content!\n\n[View on MintStars](${contentUrl})`
    )
    .setURL(contentUrl)
    .setTimestamp()
    .setFooter({ text: 'MintStars' });
}

/**
 * Build a tip-link embed with a CTA button that opens the payment page.
 */
export function createTipLinkEmbed(creatorName, amount, paymentUrl) {
  const embed = new EmbedBuilder()
    .setColor(0x00AE86)
    .setTitle('💸 Tip Link Generated')
    .setDescription(
      `Send **${formatCurrency(amount)}** to **${creatorName}**\n\nClick the button below to complete the payment.`
    )
    .setTimestamp()
    .setFooter({ text: 'This link expires in 1 hour • MintStars' });

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setLabel(`Tip ${formatCurrency(amount)}`)
      .setStyle(ButtonStyle.Link)
      .setURL(paymentUrl)
      .setEmoji('💰'),
  );

  return { embed, row };
}

export function createSuccessEmbed(title, description) {
  return new EmbedBuilder()
    .setColor(0x57F287)
    .setTitle(title)
    .setDescription(description)
    .setTimestamp();
}

export function createErrorEmbed(title, description) {
  return new EmbedBuilder()
    .setColor(0xED4245)
    .setTitle(title)
    .setDescription(description)
    .setTimestamp();
}

export function createInfoEmbed(title, description) {
  return new EmbedBuilder()
    .setColor(0x5865F2)
    .setTitle(title)
    .setDescription(description)
    .setTimestamp();
}
