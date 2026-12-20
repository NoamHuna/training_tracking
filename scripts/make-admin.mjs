// Adds the first admin, who then adds every other coach on the users screen.
// Used once (nobody can add the first admin from the screen):
//
//   docker compose exec app npm run make-admin -- you@example.com "Your Name" "your-password"
//
// Then sign in with the email and the password.
// If the email is already a user, they become an admin and get this password.
import { randomBytes, scryptSync } from "node:crypto";
import { PrismaClient } from "@prisma/client";

const USAGE = 'Usage: npm run make-admin -- you@example.com "Your Name" "your-password"';
const email = (process.argv[2] ?? "").trim().toLowerCase();
const name = (process.argv[3] ?? "").trim();
const password = process.argv[4] ?? "";
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error(`Missing email. ${USAGE}`);
  process.exit(1);
}
if (password.length < 6) {
  console.error(`The password must be at least 6 characters. ${USAGE}`);
  process.exit(1);
}

// Same format as src/lib/passwords.ts: "scrypt$<salt>$<hash>".
const salt = randomBytes(16).toString("hex");
const passwordHash = `scrypt$${salt}$${scryptSync(password, salt, 64).toString("hex")}`;

const prisma = new PrismaClient();
try {
  await prisma.user.upsert({
    where: { email },
    create: { email, name: name || email, isAdmin: true, passwordHash },
    update: { isAdmin: true, passwordHash, failedLogins: 0, lockedUntil: null },
  });
  console.log(`${email} is now an admin and can sign in with this password.`);
} finally {
  await prisma.$disconnect();
}
