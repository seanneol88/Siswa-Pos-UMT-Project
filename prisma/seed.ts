import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Role } from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/security";

const connectionString = process.env.DATABASE_URL;
const email = process.env.LOCAL_STAFF_EMAIL;
const displayName = process.env.LOCAL_STAFF_NAME;
const password = process.env.LOCAL_STAFF_PASSWORD;

if (!connectionString) throw new Error("DATABASE_URL is required.");
if (!email || !displayName || !password) {
  throw new Error("Set LOCAL_STAFF_EMAIL, LOCAL_STAFF_NAME, and LOCAL_STAFF_PASSWORD locally before creating a local staff account.");
}
if (password.length < 12) {
  throw new Error("LOCAL_STAFF_PASSWORD must be at least 12 characters long.");
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
const localEmail = email!;
const localDisplayName = displayName!;
const localPassword = password!;

async function main() {
  const passwordHash = await hashPassword(localPassword);

  await prisma.user.upsert({
    where: { email: localEmail.trim().toLowerCase() },
    update: { displayName: localDisplayName.trim(), passwordHash, role: Role.STAFF, active: true },
    create: { email: localEmail.trim().toLowerCase(), displayName: localDisplayName.trim(), passwordHash, role: Role.STAFF },
  });

  console.log("Created or updated one local staff account. No parcels or receiver records were seeded.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
