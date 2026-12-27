import "dotenv/config";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { emailSchema } from "@/lib/validation";
import { ALL_PERMISSIONS } from "@/lib/permissions";
import { audit } from "@/server/audit";
import { hashPassword } from "@/server/crypto";

// Usage : npm run admin:create -- email@exemple.cm Prénom Nom
const [email, firstName, lastName] = process.argv.slice(2);
const parsed = emailSchema.safeParse(email);
if (!parsed.success || !firstName || !lastName) { console.error("Usage : npm run admin:create -- email Prénom Nom"); process.exit(1); }
if (await db.user.findUnique({ where: { email: parsed.data } })) { console.error("Un compte existe déjà avec cet email."); process.exit(1); }
const password = `${randomBytes(12).toString("base64url")}7`;
const u = await db.user.create({ data: { email: parsed.data, firstName, lastName, role: "ADMIN", permissions: ALL_PERMISSIONS, passwordHash: await hashPassword(password), termsAcceptedAt: new Date(), emailVerifiedAt: new Date() } });
await audit({ action: "admin.created", actorType: "SYSTEM", targetType: "User", targetId: u.id });
console.log(`Administrateur créé. Mot de passe provisoire, à changer tout de suite : ${password}`);
process.exit(0);
