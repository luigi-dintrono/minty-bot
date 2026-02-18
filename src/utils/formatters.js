import { EmbedBuilder } from 'discord.js';

/**
 * Message formatting utilities
 */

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
  // Convert 24h to 12h if needed
  if (timeString.includes('AM') || timeString.includes('PM')) {
    return timeString;
  }
  
  const [hours, minutes] = timeString.split(':');
  const hour = parseInt(hours);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;
  
  return `${hour12}:${minutes} ${ampm}`;
}

export function createTipEmbed(fan, amount, creatorName) {
  return new EmbedBuilder()
    .setColor(0x00AE86)
    .setTitle('💰 Tip Received!')
    .setDescription(`**${fan}** just tipped **${formatCurrency(amount)}** to **${creatorName}**!`)
    .setTimestamp()
    .setFooter({ text: 'Mintsars' });
}

export function createBookingEmbed(fan, date, time) {
  return new EmbedBuilder()
    .setColor(0x5865F2)
    .setTitle('📅 Booking Confirmed')
    .setDescription(`**${fan}** has booked a session`)
    .addFields(
      { name: 'Date', value: formatDate(date), inline: true },
      { name: 'Time', value: formatTime(time), inline: true }
    )
    .setTimestamp()
    .setFooter({ text: 'Mintsars' });
}

export function createContentAnnouncementEmbed(contentType, contentUrl, creatorName) {
  const typeEmojis = {
    video: '🎥',
    photo: '📸',
    post: '📝',
    limitedEdition: '⭐',
  };
  
  const emoji = typeEmojis[contentType] || '📝';
  const typeName = contentType === 'limitedEdition' ? 'Limited Edition Content' : 
                   contentType.charAt(0).toUpperCase() + contentType.slice(1);
  
  return new EmbedBuilder()
    .setColor(0xFF6B6B)
    .setTitle(`${emoji} New ${typeName} from ${creatorName}`)
    .setDescription(`Check it out: [View Content](${contentUrl})`)
    .setURL(contentUrl)
    .setTimestamp()
    .setFooter({ text: 'Mintsars' });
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
