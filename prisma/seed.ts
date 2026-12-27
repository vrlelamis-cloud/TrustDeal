import "dotenv/config";
import { randomBytes, randomUUID } from "node:crypto";
import sharp from "sharp";
import { db } from "@/lib/db";
import { isDemoMode } from "@/lib/env";
import { ALL_PERMISSIONS } from "@/lib/permissions";
import { hashPassword } from "@/server/crypto";
import { storeImage } from "@/server/files";
import { openDispute } from "@/server/services/disputes";
import { simulate, startPayment } from "@/server/services/payments";
import { acceptInvitation, confirmReceipt, createTransaction, declareShipment, reviewSeller } from "@/server/services/transactions";
import { refreshTrustScore } from "@/server/services/trustscore";
import type { SessionUser } from "@/server/session";

/**
 * DONNÉES FICTIVES. Personnes, emails (.test n'existe pas sur Internet) et numéros sont inventés.
 * Elles passent par les mêmes services que l'application : elles respectent donc toutes les règles.
 */
if (!isDemoMode()) { console.error("Refusé : les données de démo ne s'installent qu'avec PAYMENT_PROVIDER=sandbox."); process.exit(1); }
if (await db.user.findUnique({ where: { email: "vendeur@demo.trustdeal.test" } })) { console.log("Données de démo déjà présentes."); process.exit(0); }

const gen = () => `Demo-${randomBytes(6).toString("base64url")}9`;
// Un mot de passe choisi par l'utilisateur n'est jamais écrit dans les journaux de déploiement
const shown = (value: string, chosen?: string) => (chosen ? "(celui que tu as choisi)" : value);
const demoPassword = process.env.SEED_DEMO_PASSWORD || gen(), adminPassword = process.env.SEED_ADMIN_PASSWORD || gen();

async function person(email: string, firstName: string, city: string, password: string, extra = {}): Promise<SessionUser> {
  const u = await db.user.create({ data: { email, firstName, lastName: "Fictif", city, passwordHash: await hashPassword(password), termsAcceptedAt: new Date(), emailVerifiedAt: new Date(), isDemo: true, emailNotifications: false, ...extra } });
  await refreshTrustScore(u.id);
  return { ...u, sessionId: randomUUID(), confirmedAt: null };
}
const image = (label: string, color: string) =>
  sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="675"><rect width="900" height="675" fill="${color}"/><rect x="300" y="190" width="300" height="230" rx="28" fill="#fff" opacity=".9"/><text x="450" y="500" font-family="sans-serif" font-size="46" font-weight="700" fill="#fff" text-anchor="middle">${label}</text><text x="450" y="560" font-family="sans-serif" font-size="30" fill="#fff" text-anchor="middle">Image fictive</text></svg>`)).png().toBuffer();

const seller = await person("vendeur@demo.trustdeal.test", "Mireille", "Yaoundé", demoPassword);
const buyer = await person("acheteur@demo.trustdeal.test", "Boris", "Douala", demoPassword);
await person("admin@demo.trustdeal.test", "Admin", "Yaoundé", adminPassword, { role: "ADMIN", permissions: ALL_PERMISSIONS });

async function sale(name: string, category: "PHONES" | "COMPUTERS" | "APPLIANCES" | "FASHION" | "FURNITURE", priceXaf: number, color: string, feePayer: "BUYER" | "SELLER" | "SPLIT" = "BUYER", deliveryFeeXaf = 0) {
  const photo = await storeImage(seller.id, "PRODUCT_PHOTO", await image(name.split(",")[0], color));
  const t = await createTransaction(seller, { name, category, priceXaf, deliveryFeeXaf, feePayer, photoIds: [photo.id], description: "Annonce fictive de démonstration. Bon état, accessoires inclus.", sellerCity: "Yaoundé", deliveryCity: "Douala", deliveryMethod: "BUS_AGENCY", receiptConditions: "Vérifier l'état général et le fonctionnement avant de confirmer." });
  return { id: t.id, token: t.inviteUrl.split("/t/")[1] };
}
const accept = (s: { token: string }) => acceptInvitation(buyer, s.token);
async function pay(s: { id: string }) { const p = await startPayment(buyer, s.id, { method: "MTN_MOMO", phone: "+237670000000" }, randomUUID()); await simulate(buyer, p.id, "success"); }
const send = (s: { id: string }) => declareShipment(seller, s.id, { carrier: "Agence fictive", trackingNumber: "DEMO-0001" });

const done = await sale("Téléphone Nova X, 128 Go", "PHONES", 50_000, "#1456D9");
await accept(done); await pay(done); await send(done); await confirmReceipt(buyer, done.id); await reviewSeller(buyer, done.id, 5, "Produit conforme (avis fictif).");
const disputed = await sale("Mixeur de cuisine", "APPLIANCES", 18_000, "#8A4B04", "SPLIT");
await accept(disputed); await pay(disputed); await send(disputed);
await openDispute(buyer, disputed.id, { reason: "DAMAGED", description: "Litige fictif : le bol est fendu à l'ouverture du colis.", evidenceIds: [(await storeImage(buyer.id, "DISPUTE_EVIDENCE", await image("Bol fendu", "#B91C1C"))).id] });
const shipped = await sale("Ordinateur portable 14 pouces", "COMPUTERS", 185_000, "#102A56", "BUYER", 3_000);
await accept(shipped); await pay(shipped); await send(shipped);
await accept(await sale("Table basse en bois", "FURNITURE", 35_000, "#6B4A2B", "SELLER", 5_000));
await sale("Sac à main en cuir", "FASHION", 22_500, "#7A2E5D");

console.log(`
Comptes de démonstration (fictifs) :
  Vendeur        vendeur@demo.trustdeal.test   ${shown(demoPassword, process.env.SEED_DEMO_PASSWORD)}
  Acheteur       acheteur@demo.trustdeal.test  ${shown(demoPassword, process.env.SEED_DEMO_PASSWORD)}
  Administrateur admin@demo.trustdeal.test     ${shown(adminPassword, process.env.SEED_ADMIN_PASSWORD)}
Un mot de passe affiché ici ne le sera plus ensuite : note-le.`);
process.exit(0);
