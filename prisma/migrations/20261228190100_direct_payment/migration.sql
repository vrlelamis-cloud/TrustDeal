-- Paiement direct entre l'acheteur et le vendeur : TrustDeal note ce que chacun déclare, sans toucher à l'argent.
ALTER TABLE "Transaction"
  ADD COLUMN "payTiming" "PayTiming",
  ADD COLUMN "payTo" TEXT,
  ADD COLUMN "declaredMethod" "DirectMethod",
  ADD COLUMN "declaredRef" TEXT,
  ADD COLUMN "declaredAt" TIMESTAMP(3),
  ADD COLUMN "sellerPaidAt" TIMESTAMP(3),
  -- Une vente directe ne peut jamais prendre un statut où un prestataire garde, verse ou rembourse l'argent
  ADD CONSTRAINT "Transaction_direct_status_check" CHECK (
    CASE WHEN "payTiming" IS NULL THEN "status" <> 'COMPLETED'
         ELSE "status" NOT IN ('PAYMENT_CONFIRMED', 'PAYOUT_CONFIRMED', 'REFUNDED') END
  ),
  -- Sans prestataire, aucune commission ne peut être prélevée
  ADD CONSTRAINT "Transaction_direct_no_fee_check" CHECK ("payTiming" IS NULL OR "commissionXaf" = 0);

CREATE FUNCTION trustdeal_protect_direct() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD."payTiming" IS DISTINCT FROM NEW."payTiming" THEN
    RAISE EXCEPTION 'Le mode de paiement est figé' USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  IF OLD."status" = 'COMPLETED' AND NEW."status" <> OLD."status" THEN
    RAISE EXCEPTION 'Transaction close : statut figé' USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "Transaction_protect_direct" BEFORE UPDATE ON "Transaction"
  FOR EACH ROW EXECUTE FUNCTION trustdeal_protect_direct();
