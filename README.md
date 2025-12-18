# Foosball Tracker

A Next.js web application for tracking foosball players and games with admin authentication.

## Tech Stack

- **Framework:** Next.js 14 (App Router)
- **Database:** NeonDB (PostgreSQL)
- **ORM:** Prisma 6
- **Styling:** Tailwind CSS
- **Authentication:** Simple password authentication with HTTP-only cookies
- **Deployment:** Vercel-ready

## Features

- Admin authentication with secure password hashing
- Player management (CRUD operations)
- Game registration with team assignment
- Dashboard with leaderboard and statistics
- Recent games tracking
- Win/loss/tie statistics per player

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Database

Create a PostgreSQL database on [NeonDB](https://neon.tech) (or any PostgreSQL provider).

### 3. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

Edit `.env`:

```env
# Database - Your NeonDB connection string
DATABASE_URL="postgresql://user:password@host.neon.tech/dbname?sslmode=require"

# Admin credentials
ADMIN_USERNAME="admin"
ADMIN_PASSWORD_HASH=""  # Generate this in step 4

# Session secret (generate a random string)
SESSION_SECRET="your-random-secret-key-here"
```

### 4. Generate Admin Password Hash

```bash
npx tsx scripts/hash-password.ts your-password-here
```

Copy the generated hash to `ADMIN_PASSWORD_HASH` in your `.env` file.

### 5. Run Database Migrations

```bash
npx prisma migrate dev --name init
```

This will create the necessary database tables.

### 6. Generate Prisma Client

```bash
npx prisma generate
```

### 7. Start Development Server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) to see your app.

## Project Structure

```
/
├── prisma/
│   └── schema.prisma          # Database schema
├── src/
│   ├── app/
│   │   ├── page.tsx           # Landing page
│   │   ├── login/             # Login page
│   │   ├── admin/             # Protected admin pages
│   │   │   ├── page.tsx       # Dashboard
│   │   │   ├── players/       # Player management
│   │   │   └── games/         # Game management
│   │   └── api/               # API routes
│   │       ├── auth/          # Authentication endpoints
│   │       ├── players/       # Player CRUD
│   │       └── games/         # Game CRUD
│   ├── lib/
│   │   ├── db.ts              # Prisma client
│   │   └── auth.ts            # Auth utilities
│   ├── components/
│   │   ├── Navbar.tsx
│   │   ├── PlayerForm.tsx
│   │   └── GameForm.tsx
│   └── middleware.ts          # Route protection
├── scripts/
│   └── hash-password.ts       # Password hash generator
└── .env                       # Environment variables (not in git)
```

## Database Schema

### Players
- `id` (UUID, primary key)
- `name` (String, required)
- `email` (String, optional, unique)
- `createdAt` (DateTime)
- `updatedAt` (DateTime)

### Games
- `id` (UUID, primary key)
- `playedAt` (DateTime)
- `team1Score` (Int)
- `team2Score` (Int)
- `createdAt` (DateTime)
- `updatedAt` (DateTime)

### GamePlayers (junction table)
- `id` (UUID, primary key)
- `gameId` (UUID, foreign key)
- `playerId` (UUID, foreign key)
- `team` (Int: 1 or 2)

## Deployment to Vercel

1. Push your code to GitHub (make sure `.env` is in `.gitignore`)
2. Import your project in Vercel
3. Add environment variables in Vercel dashboard:
   - `DATABASE_URL`
   - `ADMIN_USERNAME`
   - `ADMIN_PASSWORD_HASH`
   - `SESSION_SECRET`
4. Deploy

After deployment, run migrations against your production database:

```bash
npx prisma migrate deploy
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Start production server
- `npx prisma studio` - Open Prisma Studio (database GUI)
- `npx prisma migrate dev` - Create and apply migrations
- `npx tsx scripts/hash-password.ts <password>` - Generate password hash

## Security Notes

- Admin credentials are stored as environment variables
- Passwords are hashed using bcrypt (10 rounds)
- Sessions use HTTP-only cookies
- All admin routes are protected by middleware
- `.env` file is excluded from git

## Development Tips

1. Use Prisma Studio to view/edit data:
   ```bash
   npx prisma studio
   ```

2. Reset database (careful - deletes all data):
   ```bash
   npx prisma migrate reset
   ```

3. Format Prisma schema:
   ```bash
   npx prisma format
   ```

## License

MIT
