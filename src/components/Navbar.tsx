"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const isActive = (path: string) => {
    if (path === "/admin") {
      return pathname === "/admin";
    }
    return pathname.startsWith(path);
  };

  const linkClass = (path: string) =>
    `px-3 py-2 rounded-md text-sm font-medium transition-colors ${
      isActive(path)
        ? "bg-blue-700 text-white"
        : "text-gray-300 hover:bg-blue-600 hover:text-white"
    }`;

  return (
    <nav className="bg-blue-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <Link href="/admin" className="text-white font-bold text-xl">
              Foosball Tracker
            </Link>
            <div className="ml-10 flex items-baseline space-x-4">
              <Link href="/admin" className={linkClass("/admin")}>
                Dashboard
              </Link>
              <Link href="/admin/players" className={linkClass("/admin/players")}>
                Players
              </Link>
              <Link href="/admin/games" className={linkClass("/admin/games")}>
                Games
              </Link>
              <Link href="/admin/quick-match" className={linkClass("/admin/quick-match")}>
                Quick Match
              </Link>
              <Link href="/admin/tournament" className={linkClass("/admin/tournament")}>
                Tournament
              </Link>
              <Link href="/admin/api-test" className={linkClass("/admin/api-test")}>
                API Test
              </Link>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="px-3 py-2 rounded-md text-sm font-medium text-gray-300 hover:bg-red-600 hover:text-white transition-colors"
          >
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
}
