-- Garanties que Prisma ne sait pas exprimer : elles tiennent même si le code applicatif a un bug.

-- 1. Montants : entiers positifs et cohérents entre eux
ALTER TABLE "Transaction"
  ADD CONSTRAINT "Transaction_amounts_check" CHECK (
    "priceXaf" > 0
    AND "deliveryFeeXaf" >= 0
    AND "commissionBps" BETWEEN 0 AND 2000
    AND "commissionBuyerXaf" >= 0
    AND "commissionSellerXaf" >= 0
    AND "commissionXaf" = "commissionBuyerXaf" + "commissionSellerXaf"
    AND "totalPaidXaf" = "priceXaf" + "deliveryFeeXaf" + "commissionBuyerXaf"
    AND "sellerNetXaf" = "priceXaf" + "deliveryFeeXaf" - "commissionSellerXaf"
    AND "sellerNetXaf" > 0
  ),
  ADD CONSTRAINT "Transaction_distinct_parties_check" CHECK ("buyerId" IS NULL OR "buyerId" <> "sellerId");

ALTER TABLE "Payment" ADD CONSTRAINT "Payment_amount_check" CHECK ("amountXaf" > 0 AND "currency" = 'XAF');
ALTER TABLE "Review" ADD CONSTRAINT "Review_rating_check" CHECK ("rating" BETWEEN 1 AND 5);
ALTER TABLE "TrustScore" ADD CONSTRAINT "TrustScore_range_check" CHECK ("score" BETWEEN 0 AND 100);

-- 2. Doubles paiements : un seul encaissement vivant par transaction
CREATE UNIQUE INDEX "Payment_one_live_collection"
  ON "Payment" ("transactionId")
  WHERE "kind" = 'COLLECTION' AND "status" <> 'FAILED';

-- 3. Une seule sortie d'argent par transaction : versement OU remboursement, jamais les deux
CREATE UNIQUE INDEX "Payment_one_live_outflow"
  ON "Payment" ("transactionId")
  WHERE "kind" IN ('PAYOUT', 'REFUND') AND "status" <> 'FAILED';

-- 4. Un seul litige actif et une seule invitation active par transaction
CREATE UNIQUE INDEX "Dispute_one_active"
  ON "Dispute" ("transactionId")
  WHERE "status" IN ('OPEN', 'UNDER_REVIEW', 'INFO_REQUIRED');

CREATE UNIQUE INDEX "Invitation_one_active"
  ON "TransactionInvitation" ("transactionId")
  WHERE "status" = 'ACTIVE';

-- 5. Journaux en ajout seul
CREATE FUNCTION trustdeal_append_only() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'La table % est en ajout seul : % interdit', TG_TABLE_NAME, TG_OP
    USING ERRCODE = 'integrity_constraint_violation';
END $$;

CREATE TRIGGER "AuditLog_append_only" BEFORE UPDATE OR DELETE ON "AuditLog"
  FOR EACH ROW EXECUTE FUNCTION trustdeal_append_only();
CREATE TRIGGER "AdminAction_append_only" BEFORE UPDATE OR DELETE ON "AdminAction"
  FOR EACH ROW EXECUTE FUNCTION trustdeal_append_only();
CREATE TRIGGER "TransactionEvent_append_only" BEFORE UPDATE OR DELETE ON "TransactionEvent"
  FOR EACH ROW EXECUTE FUNCTION trustdeal_append_only();
CREATE TRIGGER "PaymentEvent_append_only" BEFORE UPDATE OR DELETE ON "PaymentEvent"
  FOR EACH ROW EXECUTE FUNCTION trustdeal_append_only();

-- 6. Montants et parties figés ; une transaction close ne change plus de statut
CREATE FUNCTION trustdeal_protect_transaction() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Une transaction ne se supprime pas' USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  IF (OLD."priceXaf", OLD."deliveryFeeXaf", OLD."commissionXaf", OLD."totalPaidXaf", OLD."sellerNetXaf", OLD."sellerId", OLD."reference")
     IS DISTINCT FROM
     (NEW."priceXaf", NEW."deliveryFeeXaf", NEW."commissionXaf", NEW."totalPaidXaf", NEW."sellerNetXaf", NEW."sellerId", NEW."reference") THEN
    RAISE EXCEPTION 'Les montants et le vendeur sont figés' USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  IF OLD."buyerId" IS NOT NULL AND NEW."buyerId" IS DISTINCT FROM OLD."buyerId" THEN
    RAISE EXCEPTION 'L''acheteur est figé' USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  IF OLD."status" IN ('PAYOUT_CONFIRMED', 'CANCELLED', 'REFUNDED') AND NEW."status" <> OLD."status" THEN
    RAISE EXCEPTION 'Transaction close : statut figé' USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER "Transaction_protect" BEFORE UPDATE OR DELETE ON "Transaction"
  FOR EACH ROW EXECUTE FUNCTION trustdeal_protect_transaction();
