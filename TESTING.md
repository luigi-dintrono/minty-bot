# Testing Guide for Minty Parakeet Bot

## Prerequisites

1. **Node.js** (v18 or higher recommended)
2. **Discord Bot Token** – create a bot at https://discord.com/developers/applications
3. **Discord Server** – a test server where you have admin permissions
4. **MintStars API credentials** – API key and webhook secret (optional for local testing)

## Setup Steps

### 1. Install Dependencies

```bash
npm install
```

### 2. Create Environment File

Create a `.env` file in the root directory:

```env
DISCORD_BOT_TOKEN=your_bot_token_here
DISCORD_CLIENT_ID=your_client_id_here
WEBHOOK_PORT=3000

# MintStars integration (optional for local testing)
MINTSTARS_API_BASE_URL=https://mintstars.com/api
MINTSTARS_API_KEY=your_api_key
MINTSTARS_WEBHOOK_SECRET=your_webhook_secret
MINTSTARS_TIP_BASE_URL=https://mintstars.com/tip
MINTSTARS_TIP_SIGNING_KEY=test_signing_key
MINTSTARS_TIP_LINK_TTL=3600
```

**How to get your Discord Bot Token:**
1. Go to https://discord.com/developers/applications
2. Create a new application or select an existing one
3. Go to "Bot" section
4. Click "Reset Token" or copy existing token
5. Copy the token to your `.env` file

**How to get your Client ID:**
1. In the same Discord Developer Portal
2. Go to "General Information"
3. Copy the "Application ID"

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
  Tip webhook:     POST http://localhost:3000/webhooks/tip
  Content webhook: POST http://localhost:3000/webhooks/content
  Health check:    GET  http://localhost:3000/health
```

## Testing Checklist

### 1. Creator Account Linking

#### Link MintStars Account
```
/setup account token:your_mintstars_api_token
```
**Expected:** The bot validates the token against MintStars API, returns creator display name, username, and verified status. The guild is now linked to the creator.

#### View Configuration
```
/setup view
```
**Expected:** Full configuration overview showing MintStars creator name, verification status, link timestamps, announcement settings, and webhook registration.

#### Unlink Account
```
/setup unlink
```
**Expected:** MintStars account is unlinked, webhook is unregistered.

### 2. Announcement Configuration

#### Set Announcement Channel
```
/setup announcements channel:#announcements all-posts:true tips:true
```
**Expected:** Channel set and settings updated

#### Set Tip Threshold
```
/setup tip-threshold amount:5
```
**Expected:** Only tips of $5.00 or more trigger announcements

#### Set Tip Template
```
/setup tip-template template:"🎉 ${fan} just tipped ${amount}! Thank you!"
```
**Expected:** Template saved

### 3. Tipping from Discord

#### Generate Tip Link
```
/tip amount:10
```
**Expected:**
- Bot generates a secure, time-limited payment link
- Embed shows the amount and creator name
- Button links to the payment page
- Link expires after the configured TTL (default 1 hour)

#### Roll Tip
```
/rolltip min:5 max:50
```
**Expected:**
- Random amount rolled
- Secure payment link generated for the rolled amount
- Fun dice-roll message

### 4. Webhook – Tip Announcements

When a tip is completed on MintStars, the platform sends a webhook:

```bash
curl -X POST http://localhost:3000/webhooks/tip \
  -H "Content-Type: application/json" \
  -d '{
    "creatorId": "CREATOR_ID_FROM_SETUP",
    "tipperName": "GenerousFan",
    "tipperId": "discord_user_id_or_platform_id",
    "amount": 25,
    "transactionId": "txn_abc123"
  }'
```

**Expected:**
- Bot posts announcement in configured channel
- Embed includes tipper name, tip amount, creator name
- Tips below the configured threshold are silently skipped

### 5. Webhook – Content Announcements

When a creator publishes new media:

```bash
curl -X POST http://localhost:3000/webhooks/content \
  -H "Content-Type: application/json" \
  -d '{
    "creatorId": "CREATOR_ID_FROM_SETUP",
    "contentType": "video",
    "contentUrl": "https://mintstars.com/content/video123",
    "title": "My New Video"
  }'
```

**Expected:**
- Bot posts announcement in configured channel
- Embed includes media title and link
- Only enabled content types are announced

#### Test Different Content Types

```bash
# Photo with title
curl -X POST http://localhost:3000/webhooks/content \
  -H "Content-Type: application/json" \
  -d '{"creatorId": "CREATOR_ID", "contentType": "photo", "contentUrl": "https://example.com/photo", "title": "Behind the Scenes"}'

# Limited Edition
curl -X POST http://localhost:3000/webhooks/content \
  -H "Content-Type: application/json" \
  -d '{"creatorId": "CREATOR_ID", "contentType": "limitedEdition", "contentUrl": "https://example.com/limited", "title": "Exclusive Drop"}'
```

### 6. Webhook Signature Verification

If `MINTSTARS_WEBHOOK_SECRET` is set, all webhook requests must include a valid HMAC-SHA256 signature in the `X-MintStars-Signature` header:

```bash
# Generate signature (example with openssl)
SECRET="your_webhook_secret"
BODY='{"creatorId":"abc","tipperName":"fan","amount":10}'
SIG=$(echo -n "$BODY" | openssl dgst -sha256 -hmac "$SECRET" | cut -d' ' -f2)

curl -X POST http://localhost:3000/webhooks/tip \
  -H "Content-Type: application/json" \
  -H "X-MintStars-Signature: $SIG" \
  -d "$BODY"
```

**Expected:** Request succeeds with valid signature, returns 401 with invalid signature.

### 7. Creator Page Link

```
/mintsars
```
**Expected:** Embed with creator name, avatar, and link to MintStars page

### 8. Booking System

Same as before – see `/setup booking`, `/setup availability`, `/book schedule`, `/book availability`, `/book my-bookings`.

### 9. Custom Commands

Same as before – see `/custom create`, `/custom list`, `/custom delete`, `/custom toggle`.

## Multi-Server Testing

The bot supports the same creator account linked across multiple Discord servers:

1. Invite bot to two test servers
2. Run `/setup account` with the same token in both
3. Send a tip webhook – both servers should receive the announcement
4. Each server maintains its own announcement channel and settings

## Testing Scenarios

### Scenario 1: Full Creator Setup
1. `/setup account token:your_token`
2. `/setup announcements channel:#tips tips:true`
3. `/setup tip-threshold amount:5`
4. `/setup view` – confirm everything
5. Send a tip webhook – see announcement

### Scenario 2: Fan Tipping Flow
1. Fan uses `/tip amount:25` – gets payment link
2. Fan opens link, completes payment on MintStars
3. MintStars fires webhook to `/webhooks/tip`
4. Bot announces tip in configured channel
5. Both fan and community see the celebration

### Scenario 3: Content Publishing
1. Creator publishes media on MintStars
2. MintStars fires webhook to `/webhooks/content`
3. Bot announces new content with title and link

## Troubleshooting

### Bot doesn't respond to commands
- Check if bot is online in Discord
- Verify bot has necessary permissions
- Check console for errors
- Ensure commands are registered (check console output)

### Webhook not working
- Verify webhook server is running (check console)
- Test health endpoint first: `curl http://localhost:3000/health`
- Check creatorId matches the one from `/setup account`
- Verify announcement channel is configured
- If signature verification fails, check the webhook secret

### "Creator not configured" errors
- Run `/setup account` with a valid MintStars token first
- Verify the account was linked: `/setup view`

### Tip link not generated
- Make sure the creator account is linked
- Check console for MintStars API errors
- The bot falls back to locally-signed links if the API is unavailable
