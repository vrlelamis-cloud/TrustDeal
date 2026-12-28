import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { ChevronLeft, Loader2 } from "lucide-react";
import type { TransactionStatus } from "@/generated/prisma/enums";
import type { Lang } from "@/lib/i18n";
import { STATUS_TONE, statusLabel } from "@/lib/labels";
import { Seal } from "./seal";

const VARIANT = {
  primary: "bg-primary text-on-primary hover:bg-primary-press",
  safe: "bg-safe text-white hover:bg-safe-press",
  danger: "bg-alert text-white hover:brightness-90",
  secondary: "border-[1.5px] border-primary-strong text-primary-strong hover:bg-primary-soft",
  ghost: "border border-field text-ink hover:bg-sunken",
};
export type Variant = keyof typeof VARIANT;
/** Ce qui se touche est rond, comme la pièce. */
export const buttonClass = (v: Variant = "primary", extra = "") =>
  `inline-flex min-h-13 items-center justify-center gap-2 rounded-full px-6 py-2.5 text-center font-semibold transition duration-200 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-55 ${VARIANT[v]} ${extra}`;

export function Button({ variant = "primary", busy, className = "", children, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; busy?: boolean }) {
  return (
    <button {...p} disabled={busy || p.disabled} aria-busy={busy} className={buttonClass(variant, className)}>
      {busy && <Loader2 className="size-5 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}
export function ButtonLink({ href, variant = "primary", className = "", children }: { href: string; variant?: Variant; className?: string; children: ReactNode }) {
  return <Link href={href} className={buttonClass(variant, className)}>{children}</Link>;
}

export const Card = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <section className={`panel p-5 ${className}`}>{children}</section>
);

/** Rubrique d'un document : un filet à l'encre, un titre, et rien autour. */
export const Section = ({ title, children, className = "" }: { title: string; children: ReactNode; className?: string }) => (
  <section className={`border-t-2 border-ink pt-3 ${className}`}><h2 className="text-xl">{title}</h2>{children}</section>
);

/** `small` : pour un titre écrit par une personne (nom de produit), souvent long. */
export function PageTitle({ title, back, backLabel, small, children }: { title: string; back?: string; backLabel?: string; small?: boolean; children?: ReactNode }) {
  return (
    <header className={`mb-5 ${back ? "max-md:-mt-3" : ""}`}>
      {back && (
        <Link href={back} className="-ml-2 mb-1 inline-flex min-h-11 items-center gap-1 rounded-full pr-3 pl-1 font-semibold text-soft hover:text-ink">
          <ChevronLeft className="size-5" aria-hidden />{backLabel}
        </Link>
      )}
      <h1 className={`wrap-break-word ${small ? "text-[1.6rem] sm:text-[1.9rem]" : "text-[1.9rem]"}`}>{title}</h1>
      {children && <div className="mt-1.5 max-w-prose wrap-anywhere text-soft">{children}</div>}
    </header>
  );
}

const TONE = {
  blue: "bg-buyer-soft text-buyer-ink", green: "bg-safe-soft text-safe-ink", red: "bg-alert-soft text-alert-ink",
  amber: "bg-wait-soft text-wait-ink", grey: "bg-sunken text-soft",
};
export type Tone = keyof typeof TONE;
export const Pill = ({ tone = "grey", children }: { tone?: Tone; children: ReactNode }) => (
  <span className={`inline-flex max-w-full items-center rounded-[0.3rem] px-2 py-0.5 text-sm font-semibold ${TONE[tone]}`}>{children}</span>
);
export const StatusPill = ({ status, lang, direct = false }: { status: TransactionStatus; lang: Lang; direct?: boolean }) => <Pill tone={direct && (status === "RECEIVED" || status === "PAYMENT_PROCESSING") ? "green" : STATUS_TONE[status]}>{statusLabel(status, direct, lang)}</Pill>;

/** Message court. Sans couleur précisée, il informe : le bleu reste à l'acheteur. */
export const Notice = ({ tone, title, children }: { tone?: Tone; title?: string; children?: ReactNode }) => (
  <div className={`enter rounded-sheet px-4 py-3 ${tone ? TONE[tone] : "bg-sunken text-ink"}`}>
    {title && <p className="font-bold">{title}</p>}
    {children && <div>{children}</div>}
  </div>
);

export const Empty = ({ title, heading: H = "p", children, action }: { title: string; heading?: "p" | "h1"; children?: ReactNode; action?: ReactNode }) => (
  <div className="px-3 py-8 text-center">
    <Seal seed={title} buyer={false} seller={false} gap={44} className="mx-auto mb-6 size-32" />
    <H className="font-display text-2xl font-bold">{title}</H>
    {children && <p className="mx-auto mt-1 max-w-sm text-soft">{children}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const Rows = ({ items }: { items: [ReactNode, ReactNode][] }) => (
  <dl className="divide-y divide-line">
    {items.map(([k, v], i) => (
      <div key={i} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2.5">
        <dt className="text-soft">{k}</dt>
        <dd className="ml-auto text-right font-semibold wrap-anywhere">{v}</dd>
      </div>
    ))}
  </dl>
);

export const Questions = ({ items }: { items: [string, string][] }) => (
  <div className="-my-2 divide-y divide-line">{items.map(([q, a]) => (
    <details key={q} className="group py-1"><summary className="flex min-h-12 list-none items-center justify-between gap-3 font-semibold [&::-webkit-details-marker]:hidden">{q}<span className="text-2xl leading-none text-soft transition-transform duration-200 group-open:rotate-45" aria-hidden>+</span></summary><p className="enter max-w-prose pb-3 text-soft">{a}</p></details>
  ))}</div>
);

export function Pager({ page, pages, href, labels }: { page: number; pages: number; href: (p: number) => string; labels: [string, string] }) {
  if (pages < 2) return null;
  return (
    <nav className="mt-5 flex items-center justify-between gap-3">
      {page > 1 ? <ButtonLink variant="ghost" href={href(page - 1)}>{labels[0]}</ButtonLink> : <span />}
      <span className="text-soft">{page} / {pages}</span>
      {page < pages ? <ButtonLink variant="ghost" href={href(page + 1)}>{labels[1]}</ButtonLink> : <span />}
    </nav>
  );
}
