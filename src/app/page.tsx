import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 to-blue-700 flex flex-col items-center justify-center text-white p-4">
      <div className="text-center max-w-md">
        <h1 className="text-4xl font-bold mb-4">Foosball Tracker</h1>
        <p className="text-blue-200 mb-8">
          Track your foosball games, players, and statistics.
        </p>
        <Link
          href="/login"
          className="inline-block bg-white text-blue-900 font-semibold py-3 px-8 rounded-lg hover:bg-blue-50 transition-colors"
        >
          Admin Login
        </Link>
      </div>
    </div>
  );
}
