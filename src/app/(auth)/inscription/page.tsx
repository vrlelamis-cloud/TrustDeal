import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/auth-forms";
import { currentUser, safeNext } from "@/server/page";
export const metadata = { title: "Inscription" };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await currentUser()) redirect(next);
  return <RegisterForm next={next} />;
}
