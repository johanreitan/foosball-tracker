# Foosball Tracker API Documentation

All API endpoints are available at `http://localhost:3000/api` (development) or your deployed URL.

## Authentication

All `/api/*` endpoints (except `/api/auth`) require admin authentication via session cookie. Login first to receive the session cookie.

---

## Auth Endpoints

### Login
```http
POST /api/auth
Content-Type: application/json

{
  "username": "admin",
  "password": "your-password"
}
```

**Response:**
```json
{ "success": true }
```

Sets HTTP-only session cookie.

### Logout
```http
POST /api/auth/logout
```

**Response:**
```json
{ "success": true }
```

---

## Player Endpoints

### Get All Players
```http
GET /api/players
```

**Response:**
```json
[
  {
    "id": "uuid",
    "name": "John Doe",
    "email": "john@example.com",
    "elo": 1050,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
]
```

### Get Single Player
```http
GET /api/players/{id}
```

**Response:**
```json
{
  "id": "uuid",
  "name": "John Doe",
  "email": "john@example.com",
  "elo": 1050,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

### Create Player
```http
POST /api/players
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com"  // optional
}
```

**Response:**
```json
{
  "id": "uuid",
  "name": "John Doe",
  "email": "john@example.com",
  "elo": 1000,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

### Update Player
```http
PUT /api/players/{id}
Content-Type: application/json

{
  "name": "Jane Doe",
  "email": "jane@example.com"
}
```

### Delete Player
```http
DELETE /api/players/{id}
```

**Response:**
```json
{ "success": true }
```

---

## Game Endpoints

### Get All Games
```http
GET /api/games
```

**Response:**
```json
[
  {
    "id": "uuid",
    "playedAt": "2024-01-01T12:00:00.000Z",
    "team1Score": 10,
    "team2Score": 8,
    "createdAt": "2024-01-01T12:00:00.000Z",
    "updatedAt": "2024-01-01T12:00:00.000Z",
    "players": [
      {
        "playerId": "uuid",
        "team": 1,
        "player": {
          "id": "uuid",
          "name": "John Doe"
        }
      }
    ]
  }
]
```

### Get Single Game
```http
GET /api/games/{id}
```

### Create Game
```http
POST /api/games
Content-Type: application/json

{
  "team1Players": ["player-id-1", "player-id-2"],
  "team2Players": ["player-id-3", "player-id-4"],
  "team1Score": 10,
  "team2Score": 8,
  "playedAt": "2024-01-01T12:00:00.000Z"  // optional, defaults to now
}
```

**Response:**
```json
{
  "id": "uuid",
  "playedAt": "2024-01-01T12:00:00.000Z",
  "team1Score": 10,
  "team2Score": 8,
  "players": [...]
}
```

**Note:** ELO ratings are automatically calculated and updated for all players.

### Update Game
```http
PUT /api/games/{id}
Content-Type: application/json

{
  "team1Players": ["player-id-1", "player-id-2"],
  "team2Players": ["player-id-3", "player-id-4"],
  "team1Score": 10,
  "team2Score": 7
}
```

**Note:** Currently does NOT recalculate ELO (would require reverting old ELO changes).

### Delete Game
```http
DELETE /api/games/{id}
```

**Note:** Does NOT revert ELO changes.

---

## Matchmaking Endpoints

### Generate Fair Matchup
```http
POST /api/matchmaking/fair-match
Content-Type: application/json

{
  "playerIds": ["id-1", "id-2", "id-3", "id-4"]
}
```

**Response:**
```json
{
  "team1": [
    { "id": "uuid", "name": "Player 1", "elo": 1200 },
    { "id": "uuid", "name": "Player 4", "elo": 900 }
  ],
  "team2": [
    { "id": "uuid", "name": "Player 2", "elo": 1100 },
    { "id": "uuid", "name": "Player 3", "elo": 1000 }
  ],
  "eloDifference": 5
}
```

### Generate Tournament
```http
POST /api/matchmaking/tournament
Content-Type: application/json

{
  "playerIds": ["id-1", "id-2", "id-3", "id-4", "id-5", "id-6"],
  "mode": "teams"  // or "singles"
}
```

**Response for teams mode:**
```json
{
  "teams": [
    {
      "name": "Team 1",
      "players": [
        { "id": "uuid", "name": "Player 1", "elo": 1200 }
      ],
      "avgElo": 1050
    }
  ],
  "matches": [
    {
      "id": "match-0",
      "round": "Semi-Finals",
      "team1Index": 0,
      "team2Index": 1,
      "winner": null,
      "nextMatchId": "match-2"
    }
  ],
  "rounds": ["Semi-Finals", "Final"]
}
```

**Response for singles mode:**
```json
{
  "rounds": [
    {
      "roundNumber": 1,
      "matches": [
        {
          "team1": [
            { "id": "uuid", "name": "Player 1", "elo": 1200 }
          ],
          "team2": [
            { "id": "uuid", "name": "Player 3", "elo": 1000 }
          ]
        }
      ]
    }
  ]
}
```

---

## ELO Calculation Endpoint

### Calculate ELO Changes (Simulation)
```http
POST /api/elo/calculate
Content-Type: application/json

{
  "team1PlayerIds": ["id-1", "id-2"],
  "team2PlayerIds": ["id-3", "id-4"],
  "team1Score": 10,
  "team2Score": 8
}
```

**Response:**
```json
{
  "changes": [
    {
      "playerId": "uuid",
      "name": "Player 1",
      "currentElo": 1200,
      "change": 12,
      "newElo": 1212
    },
    {
      "playerId": "uuid",
      "name": "Player 2",
      "currentElo": 900,
      "change": 15,
      "newElo": 915
    }
  ]
}
```

**Note:** This only calculates changes, does NOT update the database.

---

## Example API Workflows

### Workflow 1: Quick Match via API
```bash
# 1. Get all players
curl http://localhost:3000/api/players

# 2. Generate fair matchup
curl -X POST http://localhost:3000/api/matchmaking/fair-match \
  -H "Content-Type: application/json" \
  -d '{"playerIds": ["id-1", "id-2", "id-3", "id-4"]}'

# 3. Create game with suggested teams
curl -X POST http://localhost:3000/api/games \
  -H "Content-Type: application/json" \
  -d '{
    "team1Players": ["id-1", "id-4"],
    "team2Players": ["id-2", "id-3"],
    "team1Score": 10,
    "team2Score": 8
  }'
```

### Workflow 2: Tournament via API
```bash
# 1. Generate tournament bracket
curl -X POST http://localhost:3000/api/matchmaking/tournament \
  -H "Content-Type: application/json" \
  -d '{
    "playerIds": ["id-1", "id-2", "id-3", "id-4", "id-5", "id-6"],
    "mode": "teams"
  }'

# 2. Register games for each match using /api/games
# Winners determined by scores, ELO updated automatically
```

### Workflow 3: Preview ELO Changes
```bash
# Calculate what ELO changes would be without creating game
curl -X POST http://localhost:3000/api/elo/calculate \
  -H "Content-Type: application/json" \
  -d '{
    "team1PlayerIds": ["id-1", "id-2"],
    "team2PlayerIds": ["id-3", "id-4"],
    "team1Score": 10,
    "team2Score": 8
  }'
```

---

## Error Responses

All endpoints return errors in this format:

```json
{
  "error": "Error message description"
}
```

Common HTTP status codes:
- `400` - Bad Request (invalid input)
- `401` - Unauthorized (not logged in)
- `404` - Not Found (resource doesn't exist)
- `500` - Internal Server Error

---

## Notes

- All POST/PUT requests require `Content-Type: application/json` header
- Player IDs are UUIDs
- Scores must be integers between 0-10
- ELO calculations happen automatically when creating games
- Sessions expire after 1 week
