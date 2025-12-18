import bcrypt from "bcryptjs";

const password = process.argv[2];
const hash = "$2b$10$txwc4jUGTXhJNegd6A5z7.F9e2E03JGxORcKSG3HSu6DHIzjZduYK";

if (!password) {
  console.log("Usage: npx tsx scripts/test-password.ts <password-to-test>");
  process.exit(1);
}

const isMatch = bcrypt.compareSync(password, hash);

console.log(`\nTesting password: "${password}"`);
console.log(`Against hash: ${hash}`);
console.log(`\nResult: ${isMatch ? "✅ MATCH! This password will work." : "❌ NO MATCH. Try a different password."}`);
