// Creates (or updates the password of) the team's login accounts in MongoDB.
// Usage:
//   npm run seed:users -- "you@example.com" "yourPassword" "Your Name"
//   npm run seed:users -- "teammate@example.com" "theirPassword" "Teammate Name"
// Run it once per person. Requires MONGODB_URI in .env.local.

import { MongoClient } from "mongodb";
import bcrypt from "bcryptjs";

const [, , email, password, name] = process.argv;

if (!email || !password) {
  console.error('Usage: npm run seed:users -- "email@example.com" "password" "Display Name"');
  process.exit(1);
}

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("MONGODB_URI is not set. Add it to .env.local first.");
  process.exit(1);
}

const client = new MongoClient(uri);

try {
  await client.connect();
  const db = client.db(process.env.MONGODB_DB ?? "lead_to_launch");
  const users = db.collection("users");

  const passwordHash = await bcrypt.hash(password, 10);
  await users.updateOne(
    { email: email.toLowerCase().trim() },
    {
      $set: {
        email: email.toLowerCase().trim(),
        passwordHash,
        name: name ?? email.split("@")[0],
      },
      $setOnInsert: { createdAt: new Date() },
    },
    { upsert: true },
  );

  console.log(`✓ User ready: ${email}`);
} finally {
  await client.close();
}
