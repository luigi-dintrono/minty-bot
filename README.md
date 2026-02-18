# Minty Parakeet Bot

A Discord bot that enables:
- Easy tipping with gamification
- Automatic content announcements
- Booking time with creators
- Customizable commands

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create a `.env` file with your Discord bot token:
```
DISCORD_BOT_TOKEN=your_token_here
DISCORD_CLIENT_ID=your_client_id_here
WEBHOOK_PORT=3000
```

3. Run the bot:
```bash
npm start
```

## Features

- `/setup` - Configure your creator settings
- `/tip [amount]` - Send a tip
- `/rolltip [min] [max]` - Gamified tip with dice roll
- `/mintsars` - Link to creator page
- `/book [date] [time]` - Book a session with creator
- `/custom` - Manage custom commands

## Architecture

The bot uses a modular architecture with mocked database and API integrations that can be easily swapped for real implementations later.
