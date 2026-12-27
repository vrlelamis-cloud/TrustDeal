import type { PaymentKind, PaymentMethod, PaymentStatus } from "@/generated/prisma/enums";

export type Operation = { providerRef: string; status: Exclude<PaymentStatus, "CREATED">; amountXaf: number; currency: string; failureReason?: string | null };
export type WebhookEvent = { eventId: string; providerRef: string; type: string };

/**
 * Contrat à implémenter pour brancher un prestataire agréé (MTN MoMo, Orange Money, agrégateur…).
 * TrustDeal ne détient jamais les fonds : c'est le prestataire qui les encaisse, les garde et les verse.
 */
export interface PaymentProvider {
  readonly name: string;
  readonly isSandbox: boolean;
  /** Doit être idempotent : la même clé ne crée jamais deux opérations. */
  initiate(input: {
    kind: PaymentKind; idempotencyKey: string; amountXaf: number; reference: string;
    method?: PaymentMethod; phone?: string;
  }): Promise<Operation>;
  /** Source de vérité : interroge le prestataire, jamais le navigateur. */
  getOperation(providerRef: string): Promise<Operation>;
  /** Retrouve une opération après une coupure réseau pendant initiate(). null = jamais créée. */
  findByIdempotencyKey(key: string): Promise<Operation | null>;
  /** Vérifie la signature du corps brut. Lève une erreur si elle est invalide. */
  verifyWebhook(rawBody: string, headers: Headers): WebhookEvent;
}
