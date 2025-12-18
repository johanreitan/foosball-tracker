"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import PlayerForm from "@/components/PlayerForm";

interface Player {
  id: string;
  name: string;
  email: string | null;
}

export default function EditPlayerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [player, setPlayer] = useState<Player | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchPlayer = async () => {
      try {
        const response = await fetch(`/api/players/${id}`);
        if (!response.ok) {
          if (response.status === 404) {
            setError("Player not found");
          } else {
            setError("Failed to load player");
          }
          return;
        }
        const data = await response.json();
        setPlayer(data);
      } catch {
        setError("An error occurred");
      } finally {
        setLoading(false);
      }
    };

    fetchPlayer();
  }, [id]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-gray-900">Loading player...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 text-red-600 p-6 rounded-lg">
        <p>{error}</p>
        <button
          onClick={() => router.push("/admin/players")}
          className="mt-4 text-blue-600 hover:underline"
        >
          Back to Players
        </button>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Edit Player</h1>
      <div className="bg-white rounded-lg shadow p-6">
        {player && <PlayerForm player={player} />}
      </div>
    </div>
  );
}
