# Testing Guide for Mintsars Discord Bot MVP

## Prerequisites

1. **Node.js** (v18 or higher recommended)
2. **Discord Bot Token** - Create a bot at https://discord.com/developers/applications
3. **Discord Server** - A test server where you have admin permissions

## Setup Steps

### 1. Install Dependencies

```bash
npm install
```

This will install:
- `discord.js` - Discord API library
- `express` - Web server for webhooks
- `dotenv` - Environment variable management

### 2. Create Environment File

Create a `.env` file in the root directory:

```env
DISCORD_BOT_TOKEN=your_bot_token_here
DISCORD_CLIENT_ID=your_client_id_here
WEBHOOK_PORT=3000
```

**How to get your Discord Bot Token:**
1. Go to https://discord.com/developers/applications
2. Create a new application or select an existing one
3. Go to "Bot" section
4. Click "Reset Token" or copy existing token
5. Enable "Message Content Intent" under Privileged Gateway Intents
6. Copy the token to your `.env` file

**How to get your Client ID:**
1. In the same Discord Developer Portal
2. Go to "General Information"
3. Copy the "Application ID" - this is your Client ID

### 3. Invite Bot to Server

1. In Discord Developer Portal, go to "OAuth2" > "URL Generator"
2. Select scopes: `bot` and `applications.commands`
3. Select bot permissions: `Send Messages`, `Read Message History`, `Use Slash Commands`
4. Copy the generated URL and open it in your browser
5. Select your test server and authorize

### 4. Run the Bot

```bash
npm start
```

You should see:
```
Ready! Logged in as YourBot#1234
Bot is in 1 guild(s)
Started refreshing X application (/) commands.
Successfully reloaded X application (/) commands.
Webhook server running on port 3000
Content webhook endpoint: http://localhost:3000/webhooks/content
```

## Testing Checklist

### 1. Setup & Configuration

#### Test Account Linking
```
/setup account token:user_123
```
**Expected:** Success message with creator name

#### Test Tip Link
```
/setup tip-link url:https://mintsars.com/tip/creator123
```
**Expected:** Success confirmation

#### Test Creator Link
```
/setup creator-link url:https://mintsars.com/creators/creator123
```
**Expected:** Success confirmation

#### Test Announcement Configuration
```
/setup announcements channel:#announcements all-posts:true tips:true
```
**Expected:** Channel set and settings updated

#### Test Booking Setup
```
/setup booking enabled:true
```
**Expected:** Booking system enabled

#### Test Availability Setup
```
/setup availability day:Monday times:"10:00 AM, 2:00 PM, 6:00 PM"
/setup availability day:Wednesday times:"11:00 AM, 3:00 PM"
```
**Expected:** Availability slots saved

#### Test Tip Template
```
/setup tip-template template:"🎉 ${fan} just tipped ${amount}! Thank you!"
```
**Expected:** Template saved

#### View Configuration
```
/setup view
```
**Expected:** Display all current settings

### 2. Tip Commands

#### Test Basic Tip
```
/tip amount:10
```
**Expected:** 
- Tip processed successfully
- Announcement posted in configured channel (if tips enabled)
- Confirmation message

#### Test Roll Tip
```
/rolltip min:5 max:50
```
**Expected:**
- Random amount rolled
- Tip processed with rolled amount
- Fun message about the roll

### 3. Creator Link

#### Test Mintsars Command
```
/mintsars
```
**Expected:** Embed with link to creator page

### 4. Booking System

#### View Availability
```
/book availability
```
**Expected:** List of available days and time slots

#### Book a Session
```
/book schedule date:2024-12-25 time:"2:00 PM"
```
**Expected:** Booking confirmation with date and time

#### View Your Bookings
```
/book my-bookings
```
**Expected:** List of your confirmed bookings

#### Test Double Booking (Should Fail)
```
/book schedule date:2024-12-25 time:"2:00 PM"
```
**Expected:** Error - slot already booked

### 5. Custom Commands

#### Create Tip Link Command
```
/custom create name:support type:tip_link response:https://mintsars.com/tip
```
**Expected:** Command created successfully

#### Create Creator Link Command
```
/custom create name:page type:creator_link response:https://mintsars.com/creators/me
```
**Expected:** Command created successfully

#### Create Easter Egg Command
```
/custom create name:hello type:easter_egg response:"Hello! Thanks for using Mintsars bot! 🎉"
```
**Expected:** Command created

#### List Custom Commands
```
/custom list
```
**Expected:** List of all custom commands with status

#### Test Custom Commands
```
/support
/page
/hello
```
**Expected:** Each command returns its configured response

#### Toggle Command
```
/custom toggle name:hello enabled:false
```
**Expected:** Command disabled

#### Delete Command
```
/custom delete name:hello
```
**Expected:** Command deleted

### 6. Webhook Testing

#### Test Content Webhook

Use curl or Postman to send a POST request:

```bash
curl -X POST http://localhost:3000/webhooks/content \
  -H "Content-Type: application/json" \
  -d '{
    "creatorId": "user123",
    "contentType": "video",
    "contentUrl": "https://mintsars.com/content/video123",
    "timestamp": "2024-01-01T12:00:00Z"
  }'
```

**Expected:**
- Webhook receives request
- Announcement posted in configured channel
- Response with messageId

#### Test Different Content Types

```bash
# Video
curl -X POST http://localhost:3000/webhooks/content \
  -H "Content-Type: application/json" \
  -d '{"creatorId": "user123", "contentType": "video", "contentUrl": "https://example.com/video"}'

# Photo
curl -X POST http://localhost:3000/webhooks/content \
  -H "Content-Type: application/json" \
  -d '{"creatorId": "user123", "contentType": "photo", "contentUrl": "https://example.com/photo"}'

# Limited Edition
curl -X POST http://localhost:3000/webhooks/content \
  -H "Content-Type: application/json" \
  -d '{"creatorId": "user123", "contentType": "limitedEdition", "contentUrl": "https://example.com/limited"}'
```

**Expected:** Each type posts appropriate announcement if enabled

#### Health Check
```bash
curl http://localhost:3000/health
```
**Expected:** `{"status":"ok","service":"mintsars-webhook"}`

## Testing Scenarios

### Scenario 1: Complete Creator Setup Flow
1. Run `/setup account` with mock token
2. Set tip link
3. Set creator link
4. Configure announcements
5. Enable booking and set availability
6. View configuration

### Scenario 2: Fan Interaction Flow
1. Use `/mintsars` to get creator link
2. Send a tip with `/tip`
3. Check announcement channel for tip announcement
4. Use `/rolltip` for gamified tipping
5. View availability with `/book availability`
6. Book a session
7. View bookings

### Scenario 3: Custom Commands Flow
1. Create multiple custom commands
2. Test each command
3. List all commands
4. Toggle one off
5. Test that it's disabled
6. Delete a command

### Scenario 4: Content Announcements
1. Configure announcement settings
2. Send webhook for different content types
3. Verify announcements appear in channel
4. Test with disabled announcement types

## Troubleshooting

### Bot doesn't respond to commands
- Check if bot is online in Discord
- Verify bot has necessary permissions
- Check console for errors
- Ensure commands are registered (check console output)

### Webhook not working
- Verify webhook server is running (check console)
- Test health endpoint first
- Check creatorId matches the one set in `/setup account`
- Verify announcement channel is configured

### Commands not appearing in Discord
- Wait 1-2 minutes for global command registration
- Try restarting the bot
- Check Discord Developer Portal for command registration status

### "Creator not configured" errors
- Run `/setup account` first
- Verify token is valid (any string works for mock)

## Mock Data Notes

Since we're using mocked APIs and database:

- **Any token works** for `/setup account` - it will create a mock user
- **Data is in-memory** - restarting the bot clears all data
- **Tips are simulated** - no real payments are processed
- **Webhook creatorId** must match the user ID from account setup

## Next Steps for Real Integration

When ready to integrate with real Mintsars API:

1. Replace `src/services/mintsars-api.js` with real API calls
2. Replace `src/services/database.js` with real database (PostgreSQL, MongoDB, etc.)
3. Update authentication flow in `/setup account`
4. Configure real webhook URL in Mintsars platform
5. Add error handling for network issues
6. Implement rate limiting
7. Add logging/monitoring
