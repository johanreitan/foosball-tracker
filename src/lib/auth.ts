import { cookies } from "next/headers";
import bcrypt from "bcryptjs";

const SESSION_COOKIE_NAME = "admin_session";

export async function verifyPassword(password: string): Promise<boolean> {
  const storedHashBase64 = process.env.ADMIN_PASSWORD_HASH_BASE64;
  if (!storedHashBase64) {
    console.error("ADMIN_PASSWORD_HASH_BASE64 not set in environment variables");
    return false;
  }
  // Decode base64 to get the actual bcrypt hash
  const storedHash = Buffer.from(storedHashBase64, "base64").toString("utf-8");
  return bcrypt.compare(password, storedHash);
}

export async function verifyCredentials(
  username: string,
  password: string
): Promise<boolean> {
  const adminUsername = process.env.ADMIN_USERNAME;
  if (username !== adminUsername) {
    return false;
  }
  return verifyPassword(password);
}

export async function createSession(): Promise<string> {
  const sessionSecret = process.env.SESSION_SECRET;
  if (!sessionSecret) {
    throw new Error("SESSION_SECRET not set");
  }

  const timestamp = Date.now();
  const sessionData = `${timestamp}:${sessionSecret}`;
  const token = Buffer.from(sessionData).toString("base64");

  return token;
}

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7, // 1 week
    path: "/",
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function verifySession(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return false;
  }

  try {
    const sessionSecret = process.env.SESSION_SECRET;
    if (!sessionSecret) {
      return false;
    }

    const decoded = Buffer.from(token, "base64").toString();
    const [timestamp, secret] = decoded.split(":");

    if (secret !== sessionSecret) {
      return false;
    }

    // Check if session is still valid (1 week)
    const sessionTime = parseInt(timestamp, 10);
    const oneWeek = 1000 * 60 * 60 * 24 * 7;
    if (Date.now() - sessionTime > oneWeek) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

// Helper to hash a password (for setting up admin)
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

/**
 * Verify API authentication - accepts either session cookie OR API key
 * Use this in API routes to allow both web UI and external integrations
 */
export async function verifyApiAuth(request: Request): Promise<boolean> {
  // Check for API key in header
  const apiKey = request.headers.get("x-api-key");
  if (apiKey && apiKey === process.env.API_KEY) {
    return true;
  }

  // Fall back to session verification
  return verifySession();
}
