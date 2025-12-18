"use client";

import { useState } from "react";

export default function ApiTestPage() {
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const testApi = async (name: string, fn: () => Promise<any>) => {
    setLoading(true);
    setResult({ name, loading: true });
    try {
      const data = await fn();
      setResult({ name, success: true, data });
    } catch (error: any) {
      setResult({ name, success: false, error: error.message });
    } finally {
      setLoading(false);
    }
  };

  const tests = [
    {
      name: "GET All Players",
      fn: async () => {
        const res = await fetch("/api/players");
        return res.json();
      },
    },
    {
      name: "GET All Games",
      fn: async () => {
        const res = await fetch("/api/games");
        return res.json();
      },
    },
    {
      name: "Fair Matchup (4 random players)",
      fn: async () => {
        // Get all players first
        const playersRes = await fetch("/api/players");
        const players = await playersRes.json();

        if (players.length < 4) {
          throw new Error("Need at least 4 players in database");
        }

        const playerIds = players.slice(0, 4).map((p: any) => p.id);

        const res = await fetch("/api/matchmaking/fair-match", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ playerIds }),
        });
        return res.json();
      },
    },
    {
      name: "Generate Teams Tournament (6 players)",
      fn: async () => {
        const playersRes = await fetch("/api/players");
        const players = await playersRes.json();

        if (players.length < 6) {
          throw new Error("Need at least 6 players in database");
        }

        const playerIds = players.slice(0, 6).map((p: any) => p.id);

        const res = await fetch("/api/matchmaking/tournament", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ playerIds, mode: "teams" }),
        });
        return res.json();
      },
    },
    {
      name: "Generate Singles Tournament (4 players)",
      fn: async () => {
        const playersRes = await fetch("/api/players");
        const players = await playersRes.json();

        if (players.length < 4) {
          throw new Error("Need at least 4 players in database");
        }

        const playerIds = players.slice(0, 4).map((p: any) => p.id);

        const res = await fetch("/api/matchmaking/tournament", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ playerIds, mode: "singles" }),
        });
        return res.json();
      },
    },
    {
      name: "Calculate ELO Changes (simulation)",
      fn: async () => {
        const playersRes = await fetch("/api/players");
        const players = await playersRes.json();

        if (players.length < 4) {
          throw new Error("Need at least 4 players in database");
        }

        const team1PlayerIds = players.slice(0, 2).map((p: any) => p.id);
        const team2PlayerIds = players.slice(2, 4).map((p: any) => p.id);

        const res = await fetch("/api/elo/calculate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            team1PlayerIds,
            team2PlayerIds,
            team1Score: 10,
            team2Score: 7,
          }),
        });
        return res.json();
      },
    },
  ];

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">API Testing</h1>

      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">
          Test API Endpoints
        </h2>
        <p className="text-sm text-gray-900 mb-6">
          Click any button to test the API endpoint. Results will appear below.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {tests.map((test) => (
            <button
              key={test.name}
              onClick={() => testApi(test.name, test.fn)}
              disabled={loading}
              className="bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-left"
            >
              {test.name}
            </button>
          ))}
        </div>
      </div>

      {result && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            Result: {result.name}
          </h3>

          {result.loading ? (
            <div className="text-gray-500">Loading...</div>
          ) : result.success ? (
            <div>
              <div className="mb-2 text-green-600 font-medium">✓ Success</div>
              <pre className="bg-gray-50 p-4 rounded-md overflow-auto text-xs">
                {JSON.stringify(result.data, null, 2)}
              </pre>
            </div>
          ) : (
            <div>
              <div className="mb-2 text-red-600 font-medium">✗ Error</div>
              <div className="bg-red-50 text-red-800 p-4 rounded-md">
                {result.error}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="bg-blue-50 rounded-lg p-6 mt-6">
        <h3 className="font-semibold text-blue-900 mb-3">Direct URLs (GET only)</h3>
        <div className="space-y-2 text-sm">
          <div>
            <a
              href="/api/players"
              target="_blank"
              className="text-blue-600 hover:underline font-mono"
            >
              /api/players
            </a>
            <span className="text-gray-900 ml-2">- Get all players</span>
          </div>
          <div>
            <a
              href="/api/games"
              target="_blank"
              className="text-blue-600 hover:underline font-mono"
            >
              /api/games
            </a>
            <span className="text-gray-900 ml-2">- Get all games</span>
          </div>
          <div>
            <a
              href="/api/debug-env"
              target="_blank"
              className="text-blue-600 hover:underline font-mono"
            >
              /api/debug-env
            </a>
            <span className="text-gray-900 ml-2">- Debug environment</span>
          </div>
        </div>
        <p className="text-xs text-gray-900 mt-4">
          POST endpoints must be tested using the buttons above or via curl/Postman
        </p>
      </div>
    </div>
  );
}
