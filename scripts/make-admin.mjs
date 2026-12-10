// Adds the first admin, who then adds every other coach on the users screen.
// Used once (nobody can add the first admin from the screen):
//
//   docker compose exec app npm run make-admin -- you@example.com "Your Name"
//
// Then sign in: type the email, and the code that arrives by email (without
// email settings in development, the code is printed in the Docker window).
// If the email is already a user, they become an admin.
import { PrismaClient } from "@prisma/client";

const email = (process.argv[2] ?? "").trim().toLowerCase();
const name = (process.argv[3] ?? "").trim();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error('Missing email: npm run make-admin -- you@example.com "Your Name"');
  process.exit(1);
}

const prisma = new PrismaClient();
try {
  const user = await prisma.user.findUnique({ where: { email } });
  if (user) {
    await prisma.user.update({ where: { id: user.id }, data: { isAdmin: true } });
  } else {
    await prisma.user.create({ data: { email, name: name || email, isAdmin: true } });
  }
  console.log(`${email} is now an admin and can sign in with an email code.`);
} finally {
  await prisma.$disconnect();
}
