import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth-forms";
import { isDemoMode } from "@/lib/env";
import { smsAvailable } from "@/server/notify/outbox";
import { currentUser, safeNext } from "@/server/page";
export const metadata = { title: "Connexion" };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await currentUser()) redirect(next);
  return <LoginForm next={next} sms={smsAvailable()} demo={isDemoMode()} />;
}
