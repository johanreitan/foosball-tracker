const { App } = require('@slack/bolt');

// Your foosball tracker API configuration
const API_BASE_URL = process.env.FOOSBALL_API_URL || 'http://localhost:3000';
const API_KEY = process.env.FOOSBALL_API_KEY;

// Initialize Slack app
const app = new App({
  token: process.env.SLACK_BOT_TOKEN,
  signingSecret: process.env.SLACK_SIGNING_SECRET,
  socketMode: true, // Enable socket mode for development
  appToken: process.env.SLACK_APP_TOKEN,
});

// Helper function to call foosball API
async function callApi(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY,
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'API request failed');
  }

  return response.json();
}

// Helper to find player by name (case-insensitive)
async function findPlayerByName(name) {
  const players = await callApi('/api/players');
  return players.find(p => p.name.toLowerCase() === name.toLowerCase());
}

// Helper to format player list for Slack
function formatPlayerList(players) {
  return players
    .map((p, i) => `${i + 1}. *${p.name}* - ELO: ${p.elo}`)
    .join('\n');
}

// ============================================================
// SLASH COMMAND: /foosball
// ============================================================

app.command('/foosball', async ({ command, ack, respond }) => {
  await ack();

  const args = command.text.trim().split(/\s+/);
  const action = args[0];

  try {
    // /foosball leaderboard
    if (action === 'leaderboard') {
      const players = await callApi('/api/players');
      const sorted = players.sort((a, b) => b.elo - a.elo).slice(0, 10);

      await respond({
        text: '🏆 *Foosball Leaderboard* 🏆',
        blocks: [
          {
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: `🏆 *Foosball Leaderboard*\n\n${formatPlayerList(sorted)}`,
            },
          },
        ],
      });
    }

    // /foosball stats <player-name>
    else if (action === 'stats') {
      const playerName = args.slice(1).join(' ');
      if (!playerName) {
        await respond('Usage: `/foosball stats <player-name>`');
        return;
      }

      const player = await findPlayerByName(playerName);
      if (!player) {
        await respond(`Player "${playerName}" not found.`);
        return;
      }

      // Get player's game history
      const games = await callApi('/api/games');
      const playerGames = games.filter(g =>
        g.players.some(p => p.playerId === player.id)
      );

      let wins = 0, losses = 0;
      playerGames.forEach(game => {
        const playerTeam = game.players.find(p => p.playerId === player.id).team;
        const won = (playerTeam === 1 && game.team1Score > game.team2Score) ||
                    (playerTeam === 2 && game.team2Score > game.team1Score);
        if (won) wins++; else losses++;
      });

      await respond({
        text: `📊 Stats for ${player.name}`,
        blocks: [
          {
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: `📊 *Stats for ${player.name}*\n\n` +
                    `• ELO Rating: *${player.elo}*\n` +
                    `• Games Played: ${playerGames.length}\n` +
                    `• Wins: ${wins}\n` +
                    `• Losses: ${losses}\n` +
                    `• Win Rate: ${playerGames.length > 0 ? Math.round(wins / playerGames.length * 100) : 0}%`,
            },
          },
        ],
      });
    }

    // /foosball recent
    else if (action === 'recent') {
      const games = await callApi('/api/games');
      const recent = games.slice(0, 5);

      if (recent.length === 0) {
        await respond('No games recorded yet!');
        return;
      }

      const gamesList = recent.map(game => {
        const team1 = game.players.filter(p => p.team === 1).map(p => p.player.name).join(', ');
        const team2 = game.players.filter(p => p.team === 2).map(p => p.player.name).join(', ');
        const winner = game.team1Score > game.team2Score ? 'Team 1' : 'Team 2';
        const date = new Date(game.playedAt).toLocaleDateString();

        return `• *${team1}* ${game.team1Score}-${game.team2Score} *${team2}* _(${winner} won)_ - ${date}`;
      }).join('\n');

      await respond({
        text: '🎮 Recent Games',
        blocks: [
          {
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: `🎮 *Recent Games*\n\n${gamesList}`,
            },
          },
        ],
      });
    }

    // /foosball match <name1> <name2> <name3> <name4>
    else if (action === 'match') {
      const playerNames = args.slice(1);

      if (playerNames.length !== 4) {
        await respond('Usage: `/foosball match <player1> <player2> <player3> <player4>`');
        return;
      }

      // Find all players
      const players = await Promise.all(
        playerNames.map(name => findPlayerByName(name))
      );

      if (players.some(p => !p)) {
        const notFound = playerNames.filter((_, i) => !players[i]);
        await respond(`Player(s) not found: ${notFound.join(', ')}`);
        return;
      }

      // Generate fair matchup
      const playerIds = players.map(p => p.id);
      const matchup = await callApi('/api/matchmaking/fair-match', {
        method: 'POST',
        body: JSON.stringify({ playerIds }),
      });

      await respond({
        text: '⚖️ Fair Matchup Generated',
        blocks: [
          {
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: `⚖️ *Fair Matchup Generated*\n\n` +
                    `*Team 1* (Avg ELO: ${Math.round(matchup.team1.reduce((s, p) => s + p.elo, 0) / 2)})\n` +
                    matchup.team1.map(p => `• ${p.name} (${p.elo})`).join('\n') +
                    `\n\n*VS*\n\n` +
                    `*Team 2* (Avg ELO: ${Math.round(matchup.team2.reduce((s, p) => s + p.elo, 0) / 2)})\n` +
                    matchup.team2.map(p => `• ${p.name} (${p.elo})`).join('\n') +
                    `\n\n_ELO Difference: ${Math.round(matchup.eloDifference)}_`,
            },
          },
          {
            type: 'actions',
            elements: [
              {
                type: 'button',
                text: { type: 'plain_text', text: 'Register Result' },
                action_id: 'register_result',
                value: JSON.stringify({
                  team1: matchup.team1.map(p => p.id),
                  team2: matchup.team2.map(p => p.id),
                }),
              },
            ],
          },
        ],
      });
    }

    // /foosball result <score1>-<score2>
    // Example: /foosball result 10-7
    else if (action === 'result') {
      await respond({
        text: 'Use the "Register Result" button from the matchup, or use:\n' +
              '`/foosball register <player1> <player2> vs <player3> <player4> <score1>-<score2>`',
      });
    }

    // /foosball register <p1> <p2> vs <p3> <p4> <score>
    // Example: /foosball register John Jane vs Bob Alice 10-7
    else if (action === 'register') {
      const text = args.slice(1).join(' ');
      const parts = text.split(' vs ');

      if (parts.length !== 2) {
        await respond('Usage: `/foosball register <player1> <player2> vs <player3> <player4> <score1>-<score2>`');
        return;
      }

      const team1Text = parts[0].trim().split(/\s+/);
      const team2AndScore = parts[1].trim().split(/\s+/);

      const score = team2AndScore.pop();
      const team2Text = team2AndScore;

      if (!score || !score.includes('-')) {
        await respond('Score must be in format: `10-7`');
        return;
      }

      const [score1, score2] = score.split('-').map(Number);

      // Find players
      const team1Players = await Promise.all(team1Text.map(findPlayerByName));
      const team2Players = await Promise.all(team2Text.map(findPlayerByName));

      if (team1Players.some(p => !p) || team2Players.some(p => !p)) {
        await respond('One or more players not found.');
        return;
      }

      // Register game
      const game = await callApi('/api/games', {
        method: 'POST',
        body: JSON.stringify({
          team1Players: team1Players.map(p => p.id),
          team2Players: team2Players.map(p => p.id),
          team1Score: score1,
          team2Score: score2,
        }),
      });

      const winner = score1 > score2 ? 'Team 1' : 'Team 2';
      const team1Names = team1Players.map(p => p.name).join(', ');
      const team2Names = team2Players.map(p => p.name).join(', ');

      await respond({
        text: '✅ Game Registered',
        blocks: [
          {
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: `✅ *Game Registered!*\n\n` +
                    `*${team1Names}* ${score1}-${score2} *${team2Names}*\n\n` +
                    `Winner: *${winner}*\n\n` +
                    `ELO ratings have been updated! 📈`,
            },
          },
        ],
      });
    }

    // /foosball help
    else if (action === 'help' || !action) {
      await respond({
        text: 'Foosball Tracker Commands',
        blocks: [
          {
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: `🏓 *Foosball Tracker Commands*\n\n` +
                    `• \`/foosball leaderboard\` - View ELO rankings\n` +
                    `• \`/foosball stats <player>\` - View player statistics\n` +
                    `• \`/foosball recent\` - View recent games\n` +
                    `• \`/foosball match <p1> <p2> <p3> <p4>\` - Generate fair teams\n` +
                    `• \`/foosball register <p1> <p2> vs <p3> <p4> <score>\` - Register game result\n` +
                    `  Example: \`/foosball register John Jane vs Bob Alice 10-7\`\n` +
                    `• \`/foosball help\` - Show this help message`,
            },
          },
        ],
      });
    }

    else {
      await respond(`Unknown command: \`${action}\`. Use \`/foosball help\` to see available commands.`);
    }

  } catch (error) {
    console.error('Error handling command:', error);
    await respond(`Error: ${error.message}`);
  }
});

// ============================================================
// INTERACTIVE COMPONENTS (Buttons)
// ============================================================

// Handle "Register Result" button click
app.action('register_result', async ({ ack, body, client }) => {
  await ack();

  const value = JSON.parse(body.actions[0].value);

  // Open modal for score input
  await client.views.open({
    trigger_id: body.trigger_id,
    view: {
      type: 'modal',
      callback_id: 'register_result_modal',
      title: { type: 'plain_text', text: 'Register Result' },
      submit: { type: 'plain_text', text: 'Submit' },
      close: { type: 'plain_text', text: 'Cancel' },
      private_metadata: JSON.stringify(value),
      blocks: [
        {
          type: 'input',
          block_id: 'team1_score',
          label: { type: 'plain_text', text: 'Team 1 Score' },
          element: {
            type: 'static_select',
            action_id: 'score',
            options: Array.from({ length: 11 }, (_, i) => ({
              text: { type: 'plain_text', text: i.toString() },
              value: i.toString(),
            })),
          },
        },
        {
          type: 'input',
          block_id: 'team2_score',
          label: { type: 'plain_text', text: 'Team 2 Score' },
          element: {
            type: 'static_select',
            action_id: 'score',
            options: Array.from({ length: 11 }, (_, i) => ({
              text: { type: 'plain_text', text: i.toString() },
              value: i.toString(),
            })),
          },
        },
      ],
    },
  });
});

// Handle modal submission
app.view('register_result_modal', async ({ ack, view, client }) => {
  await ack();

  const metadata = JSON.parse(view.private_metadata);
  const team1Score = parseInt(view.state.values.team1_score.score.selected_option.value);
  const team2Score = parseInt(view.state.values.team2_score.score.selected_option.value);

  if (team1Score === team2Score) {
    // Re-open modal with error
    await ack({
      response_action: 'errors',
      errors: {
        team1_score: 'Scores cannot be tied!',
      },
    });
    return;
  }

  try {
    // Register game
    await callApi('/api/games', {
      method: 'POST',
      body: JSON.stringify({
        team1Players: metadata.team1,
        team2Players: metadata.team2,
        team1Score,
        team2Score,
      }),
    });

    // Get player names for response
    const players = await callApi('/api/players');
    const getNames = (ids) => ids.map(id => players.find(p => p.id === id)?.name).join(', ');

    const winner = team1Score > team2Score ? 'Team 1' : 'Team 2';

    // Post success message to channel
    await client.chat.postMessage({
      channel: view.private_metadata.channel_id || 'general',
      text: `✅ Game registered! ${getNames(metadata.team1)} ${team1Score}-${team2Score} ${getNames(metadata.team2)}. Winner: ${winner}`,
    });
  } catch (error) {
    console.error('Error registering game:', error);
  }
});

// ============================================================
// START APP
// ============================================================

(async () => {
  await app.start();
  console.log('⚡️ Foosball Slackbot is running!');
})();
