# Foosball Tracker Slackbot

A Slack bot that integrates with your Foosball Tracker API to manage games, view stats, and generate matchups directly from Slack.

## Features

- 🏆 View ELO leaderboard
- 📊 Check player statistics
- 🎮 View recent games
- ⚖️ Generate fair 4-player matchups
- ✅ Register game results
- 📈 Automatic ELO updates

## Setup

### 1. Create Slack App

1. Go to https://api.slack.com/apps
2. Click "Create New App" → "From scratch"
3. Name it "Foosball Tracker" and select your workspace

### 2. Configure Slack App

**Enable Socket Mode:**
1. Go to "Socket Mode" in sidebar
2. Enable Socket Mode
3. Generate an App-Level Token (name it "foosball-token")
4. Copy the `xapp-` token

**Add Bot Token Scopes:**
1. Go to "OAuth & Permissions"
2. Add these scopes under "Bot Token Scopes":
   - `commands` - For slash commands
   - `chat:write` - To post messages
   - `users:read` - To read user info (optional)

3. Install app to workspace
4. Copy the "Bot User OAuth Token" (`xoxb-`)

**Create Slash Command:**
1. Go to "Slash Commands"
2. Click "Create New Command"
3. Command: `/foosball`
4. Request URL: Not needed for Socket Mode
5. Short Description: "Foosball tracker commands"
6. Save

**Enable Interactivity:**
1. Go to "Interactivity & Shortcuts"
2. Turn on Interactivity
3. Request URL: Not needed for Socket Mode

### 3. Configure Environment Variables

```bash
cd examples/slackbot
cp .env.example .env
```

Edit `.env`:
```env
# From Slack App settings
SLACK_BOT_TOKEN=xoxb-your-bot-token
SLACK_SIGNING_SECRET=your-signing-secret
SLACK_APP_TOKEN=xapp-your-app-token

# Your deployed foosball tracker
FOOSBALL_API_URL=https://your-app.vercel.app
FOOSBALL_API_KEY=your-api-key-from-main-app-env
```

### 4. Install Dependencies

```bash
npm install
```

### 5. Run the Bot

```bash
npm start
```

You should see: `⚡️ Foosball Slackbot is running!`

## Usage

### Commands

```bash
# View leaderboard
/foosball leaderboard

# Check player stats
/foosball stats John

# View recent games
/foosball recent

# Generate fair matchup for 4 players
/foosball match John Jane Bob Alice

# Register a game result
/foosball register John Jane vs Bob Alice 10-7

# Show help
/foosball help
```

## How It Works

### Generate Fair Matchup
1. User runs `/foosball match Player1 Player2 Player3 Player4`
2. Bot calls `POST /api/matchmaking/fair-match`
3. Displays balanced teams with ELO info
4. Shows "Register Result" button

### Register Game
1. User clicks "Register Result" or uses `/foosball register`
2. Modal opens for score input (or parses from command)
3. Bot calls `POST /api/games` with teams and scores
4. ELO is automatically calculated and updated
5. Confirmation message posted to channel

### View Stats
1. User runs `/foosball leaderboard` or `/foosball stats Player`
2. Bot calls `GET /api/players` or `GET /api/games`
3. Formats and displays data in Slack

## API Authentication

The bot authenticates with your API using the `x-api-key` header:

```javascript
headers: {
  'x-api-key': process.env.FOOSBALL_API_KEY
}
```

Make sure your `API_KEY` environment variable is set in your main app.

## Deployment

### Option 1: Run Locally
```bash
npm start
```

### Option 2: Deploy to Heroku
```bash
heroku create foosball-slackbot
heroku config:set SLACK_BOT_TOKEN=xoxb-...
heroku config:set SLACK_SIGNING_SECRET=...
heroku config:set SLACK_APP_TOKEN=xapp-...
heroku config:set FOOSBALL_API_URL=https://your-app.vercel.app
heroku config:set FOOSBALL_API_KEY=your-key
git push heroku main
```

### Option 3: Deploy to Vercel/Railway/Render
Similar process - set environment variables and deploy.

## Development

```bash
npm run dev  # Uses nodemon for auto-reload
```

## Extending the Bot

Add more commands in `app.js`:

```javascript
app.command('/foosball', async ({ command, ack, respond }) => {
  const args = command.text.trim().split(/\s+/);
  const action = args[0];

  if (action === 'your-new-command') {
    // Call your API
    const data = await callApi('/api/your-endpoint');
    await respond(/* format response */);
  }
});
```

## Troubleshooting

**Bot not responding:**
- Check `npm start` is running
- Verify Slack tokens in `.env`
- Check Socket Mode is enabled

**API errors:**
- Verify `FOOSBALL_API_URL` is correct
- Check `FOOSBALL_API_KEY` matches your app's `.env`
- Ensure your app is deployed and accessible

**Player not found:**
- Player names must match exactly (case-insensitive)
- Add players via web UI or API first

## License

MIT
