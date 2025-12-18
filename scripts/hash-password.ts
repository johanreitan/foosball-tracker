import bcrypt from "bcryptjs";

const password = process.argv[2];

if (!password) {
  console.log("Usage: npx tsx scripts/hash-password.ts <password>");
  process.exit(1);
}

const hash = bcrypt.hashSync(password, 10);
const hashBase64 = Buffer.from(hash).toString("base64");

console.log("\nPassword hash generated!");
console.log("Add this to your .env file:\n");
console.log(`ADMIN_PASSWORD_HASH_BASE64=${hashBase64}`);
