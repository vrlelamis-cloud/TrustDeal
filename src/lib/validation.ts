import { z } from "zod";
import {
  DeliveryMethod, DirectMethod, DisputeOutcome, DisputeReason, FeePayer, PaymentMethod, PayTiming, ProductCategory, ReportReason,
} from "@/generated/prisma/enums";
import { MAX_DELIVERY_FEE_XAF, MAX_PRICE_XAF, MIN_PRICE_XAF } from "./money";

// Les messages contiennent « français|english » ; l'API renvoie la bonne moitié.
const m = (fr: string, en: string) => `${fr}|${en}`;
const text = (min: number, max: number) =>
  z.string({ error: m("Ce champ est obligatoire", "This field is required") })
    // Retire les caractères de contrôle invisibles, garde les retours à la ligne
    .transform((s) => s.replace(/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, "").trim())
    .pipe(
      z.string()
        .min(min, min <= 1 ? m("Ce champ est obligatoire", "This field is required") : m(`Écris au moins ${min} caractères`, `Write at least ${min} characters`))
        .max(max, m(`${max} caractères maximum`, `${max} characters maximum`)),
    );

export const emailSchema = z.string({ error: m("Adresse email obligatoire", "Email is required") })
  .trim().toLowerCase().max(254).pipe(z.email(m("Cette adresse email n'est pas valide", "This email address is not valid")));

export const passwordSchema = z.string({ error: m("Mot de passe obligatoire", "Password is required") })
  .min(10, m("Le mot de passe doit avoir au moins 10 caractères", "Password must have at least 10 characters"))
  .max(128, m("128 caractères maximum", "128 characters maximum"))
  .refine((p) => /\p{L}/u.test(p) && /[^\p{L}]/u.test(p), m("Mélange des lettres avec un chiffre ou un symbole", "Mix letters with a digit or symbol"))
  .refine((p) => new Set(p).size >= 5, m("Ce mot de passe est trop simple", "This password is too simple"));

/** Accepte 6XXXXXXXX, 237 6XX XX XX XX, +237… → +2376XXXXXXXX */
export const phoneSchema = z.string({ error: m("Numéro obligatoire", "Phone number is required") })
  .transform((s) => s.replace(/[\s.\-()]/g, "").replace(/^(\+|00)?237/, ""))
  .pipe(z.string().regex(/^6\d{8}$/, m("Numéro camerounais attendu, par exemple 6 70 00 00 00", "Cameroon number expected, e.g. 6 70 00 00 00")))
  .transform((s) => `+237${s}`);

const xaf = (min: number, max: number) =>
  z.number({ error: m("Entre un montant en chiffres", "Enter an amount in digits") })
    .int(m("Le montant doit être un nombre entier de FCFA", "Amount must be a whole number of FCFA"))
    .min(min, m(`Le minimum est ${min} FCFA`, `Minimum is ${min} FCFA`))
    .max(max, m(`Le maximum est ${max} FCFA`, `Maximum is ${max} FCFA`));

const uuid = z.uuid(m("Identifiant invalide", "Invalid identifier"));
const accept = z.literal(true, { error: m("Tu dois accepter pour continuer", "You must accept to continue") });

export const registerSchema = z.object({
  firstName: text(2, 50), lastName: text(2, 50), email: emailSchema, password: passwordSchema,
  city: text(2, 60).optional(), acceptTerms: accept,
});
export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1, m("Mot de passe obligatoire", "Password is required")).max(128), remember: z.boolean().default(true) });
export const forgotSchema = z.object({ email: emailSchema });
export const resetSchema = z.object({ token: z.string().min(20).max(100), password: passwordSchema });
export const tokenSchema = z.object({ token: z.string().min(20).max(100) });
export const phoneRequestSchema = z.object({ phone: phoneSchema });
export const otpSchema = z.object({ phone: phoneSchema, code: z.string().trim().regex(/^\d{6}$/, m("Le code a 6 chiffres", "The code has 6 digits")) });
export const otpLoginSchema = otpSchema.extend({ remember: z.boolean().default(true) });
export const profileSchema = z.object({
  firstName: text(2, 50), lastName: text(2, 50), city: text(0, 60), bio: text(0, 300),
}).partial();
export const settingsSchema = z.object({ locale: z.enum(["FR", "EN"]), emailNotifications: z.boolean() }).partial();
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1).max(128), newPassword: passwordSchema });
export const deleteAccountSchema = z.object({ password: z.string().min(1).max(128) });

export const createTransactionSchema = z.object({
  name: text(3, 100),
  description: text(10, 2000),
  category: z.enum(ProductCategory, m("Choisis une catégorie", "Choose a category")),
  priceXaf: xaf(MIN_PRICE_XAF, MAX_PRICE_XAF),
  deliveryFeeXaf: xaf(0, MAX_DELIVERY_FEE_XAF).default(0),
  feePayer: z.enum(FeePayer, m("Choisis qui paie la commission", "Choose who pays the fee")),
  photoIds: z.array(uuid).max(5, m("5 photos maximum", "5 photos maximum")).default([]),
  sellerCity: text(2, 60),
  deliveryCity: text(2, 60),
  deliveryMethod: z.enum(DeliveryMethod, m("Choisis un mode de livraison", "Choose a delivery method")),
  receiptConditions: text(5, 1000),
  invitedEmail: emailSchema.optional(),
  payTiming: z.enum(PayTiming, m("Choisis quand l'acheteur paie", "Choose when the buyer pays")).optional(),
  payTo: text(0, 160).optional(),
});
export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;

export const acceptInvitationSchema = z.object({ acceptTerms: accept });
export const cancelSchema = z.object({ reason: text(3, 300) });
export const paySchema = z.object({
  method: z.enum(PaymentMethod, m("Choisis un moyen de paiement", "Choose a payment method")),
  phone: phoneSchema,
});
export const sandboxSchema = z.object({ outcome: z.enum(["success", "failure"]) });
export const shipSchema = z.object({
  carrier: text(2, 80), trackingNumber: text(0, 80).optional(), note: text(0, 300).optional(),
});
const method = z.enum(DirectMethod, m("Choisis un moyen de paiement", "Choose a payment method"));
/** `method` : demandé quand l'acheteur paie à la remise, sans prestataire. */
export const receiveSchema = z.object({ confirmConform: accept, method: method.optional(), reference: text(0, 80).optional() });
export const declarePaymentSchema = z.object({ method, reference: text(0, 80).optional() });
export const answerPaymentSchema = z.object({ received: z.boolean() });
export const openDisputeSchema = z.object({
  reason: z.enum(DisputeReason, m("Choisis un motif", "Choose a reason")),
  description: text(20, 2000),
  evidenceIds: z.array(uuid).max(5).default([]),
});
export const disputeMessageSchema = z.object({ body: text(2, 2000), evidenceIds: z.array(uuid).max(5).default([]) });
export const reviewSchema = z.object({ rating: z.number().int().min(1, m("Choisis une note", "Choose a rating")).max(5), comment: text(0, 500).optional() });
export const reportSchema = z.object({
  reason: z.enum(ReportReason, m("Choisis un motif", "Choose a reason")),
  description: text(10, 1000),
  transactionId: uuid.optional(),
});
export const identitySchema = z.object({ documentId: uuid });

export const adminReasonSchema = z.object({ reason: text(5, 500) });
export const adminDisputeStatusSchema = z.object({ status: z.enum(["UNDER_REVIEW", "INFO_REQUIRED"]), message: text(5, 1000) });
export const adminResolveSchema = z.object({ outcome: z.enum(DisputeOutcome), reason: text(10, 1000) });
export const adminReportSchema = z.object({ status: z.enum(["REVIEWED", "DISMISSED"]), reason: text(5, 500) });
export const adminIdentitySchema = z.object({ decision: z.enum(["APPROVED", "REJECTED"]), reason: text(5, 500) });
export const adminSettingsSchema = z.object({
  commissionBps: z.number().int().min(0).max(2000),
  defaultFeePayer: z.enum(FeePayer),
  invitationHours: z.number().int().min(1).max(720),
  reason: text(5, 500),
});
