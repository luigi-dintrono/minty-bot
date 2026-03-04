# Minty Parakeet Bot

A Discord bot for MintStars creators that enables:
- **Creator Account Linking** – connect your Discord server to your MintStars creator account
- **Tip Announcements** – automatically celebrate tips in your community
- **Media Announcements** – notify your community when you publish new content
- **Tipping from Discord** – fans can generate secure, time-limited tip payment links
- **Gamified Tipping** – roll the dice and tip a random amount
- **Booking** – let fans book time with you
- **Custom Commands** – create bespoke slash commands

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create a `.env` file:
```env
# Discord
DISCORD_BOT_TOKEN=your_token_here
DISCORD_CLIENT_ID=your_client_id_here

# Webhook server
WEBHOOK_PORT=3000
WEBHOOK_PUBLIC_URL=https://your-server.example.com   # public URL for MintStars webhooks

# MintStars integration
MINTSTARS_API_BASE_URL=https://mintstars.com/api
MINTSTARS_API_KEY=your_api_key
MINTSTARS_WEBHOOK_SECRET=your_webhook_secret
MINTSTARS_TIP_BASE_URL=https://mintstars.com/tip
MINTSTARS_TIP_SIGNING_KEY=your_signing_key           # defaults to MINTSTARS_WEBHOOK_SECRET
MINTSTARS_TIP_LINK_TTL=3600                           # tip link lifetime in seconds (default 1 hour)
```

3. Run the bot:
```bash
npm start
```

## Commands

| Command | Description |
|---------|-------------|
| `/setup account <token>` | Link your MintStars creator account |
| `/setup announcements <channel>` | Configure which channel receives announcements |
| `/setup tip-threshold <amount>` | Set minimum tip amount that triggers an announcement |
| `/setup tip-link <url>` | Override the default tip link |
| `/setup creator-link <url>` | Override the default creator page link |
| `/setup tip-template <template>` | Customise the tip announcement message |
| `/setup booking <enabled>` | Enable / disable the booking system |
| `/setup availability <day> <times>` | Set booking time slots |
| `/setup view` | View current configuration |
| `/setup unlink` | Unlink MintStars account |
| `/tip <amount>` | Generate a secure tip payment link |
| `/rolltip [min] [max]` | Roll a random tip amount and generate payment link |
| `/mintsars` | Link to the creator's MintStars page |
| `/book schedule <date> <time>` | Book a session |
| `/book availability` | View availability |
| `/book my-bookings` | View your bookings |
| `/custom create` | Create a custom slash command |
| `/custom list` | List custom commands |
| `/custom delete <name>` | Delete a custom command |
| `/custom toggle <name> <enabled>` | Enable / disable a custom command |

## Webhook Endpoints

The bot runs an Express server to receive real-time events from MintStars:

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/webhooks/tip` | POST | Receives tip events – announces in the configured channel |
| `/webhooks/content` | POST | Receives media publish events – announces new content |
| `/health` | GET | Health check |

All webhook payloads are verified via HMAC-SHA256 signature (`X-MintStars-Signature` header) when a webhook secret is configured.

## Architecture

- **Services** – business logic (tip, config, announcement, booking)
- **Commands** – Discord slash command handlers
- **Webhooks** – Express server for MintStars event callbacks
- **Models** – data models (CreatorConfig, Tip, Booking, CustomCommand)
- **Utils** – validators, formatters, templates, crypto helpers

The bot uses an in-memory database by default. Swap `src/services/database.js` for a persistent store (PostgreSQL, MongoDB, etc.) in production.
