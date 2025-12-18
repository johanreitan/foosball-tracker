import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    hasUsername: !!process.env.ADMIN_USERNAME,
    username: process.env.ADMIN_USERNAME,
    hasPasswordHash: !!process.env.ADMIN_PASSWORD_HASH,
    passwordHashLength: process.env.ADMIN_PASSWORD_HASH?.length || 0,
    passwordHashPreview: process.env.ADMIN_PASSWORD_HASH?.substring(0, 20) + "...",
    fullHash: process.env.ADMIN_PASSWORD_HASH,
    hasSessionSecret: !!process.env.SESSION_SECRET,
    nodeEnv: process.env.NODE_ENV,
  });
}
