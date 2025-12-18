import GameForm from "@/components/GameForm";

export default function NewGamePage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Register New Game</h1>
      <div className="bg-white rounded-lg shadow p-6">
        <GameForm />
      </div>
    </div>
  );
}
