ALTER TABLE "Session" ADD COLUMN "confirmedAt" TIMESTAMP(3);
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'SECURITY_ALERT';
-- Un schéma ajouté par quelqu'un d'autre ne peut pas détourner nos déclencheurs
ALTER FUNCTION public.trustdeal_append_only() SET search_path = public, pg_temp;
ALTER FUNCTION public.trustdeal_protect_transaction() SET search_path = public, pg_temp;
