import type { ReactNode } from "react";
import { Nav } from "@/components/nav";
import { requireUser } from "@/server/page";
import { unreadCount } from "@/server/services/misc";
export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  return (
    <div className="mx-auto min-h-dvh max-w-6xl md:grid md:grid-cols-[14rem_1fr] md:gap-8 md:px-6">
      <Nav unread={await unreadCount(user.id)} admin={user.role === "ADMIN"} />
      <main id="contenu" className="mx-auto w-full max-w-2xl has-[.wide]:max-w-none px-4 pt-5 pb-32 md:px-0 md:pt-8 md:pb-12">{children}</main>
    </div>
  );
}
