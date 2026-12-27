import { env } from "@/lib/env";
import type { PaymentProvider } from "./provider";
import { sandboxProvider } from "./sandbox";

/** Enregistrer ici l'adaptateur du prestataire agréé, puis changer PAYMENT_PROVIDER. */
const PROVIDERS: Record<string, PaymentProvider> = { sandbox: sandboxProvider };

export function getProvider(name = env().PAYMENT_PROVIDER): PaymentProvider {
  const p = PROVIDERS[name];
  if (!p) throw new Error(`Prestataire de paiement « ${name} » non installé. Voir docs/PAIEMENTS.md`);
  return p;
}
