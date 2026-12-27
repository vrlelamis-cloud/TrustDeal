import type { Transporter } from "nodemailer";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

export type Message = { userId?: string; to: string; subject: string; body: string; link?: string };
interface MessageProvider { name: string; send(m: Message): Promise<"SENT" | "SIMULATED"> }

let transport: Transporter | undefined;
const smtp: MessageProvider = {
  name: "smtp",
  async send(m) {
    transport ??= (await import("nodemailer")).default.createTransport(env().SMTP_URL);
    await transport.sendMail({ from: env().EMAIL_FROM, to: m.to, subject: m.subject, text: m.link ? `${m.body}\n\n${m.link}` : m.body });
    return "SENT";
  },
};
/** Simulateur : rien ne part. Le message se lit dans l'écran « Messages de démo » du destinataire. */
const sandbox: MessageProvider = { name: "sandbox", send: async () => "SIMULATED" };

async function deliver(channel: "EMAIL" | "SMS", provider: MessageProvider, m: Message) {
  let status = "FAILED";
  try { status = await provider.send(m); }
  catch (e) { console.error(`[${channel}] échec d'envoi`, (e as Error).message); }
  const keep = provider.name === "sandbox";
  await db.outboxMessage.create({
    data: {
      userId: m.userId, channel, recipient: keep ? m.to : "masqué", subject: m.subject,
      body: keep ? m.body : null, link: keep ? m.link : null, provider: provider.name, status,
    },
  });
  return status !== "FAILED";
}

export const sendEmail = (m: Message) => deliver("EMAIL", env().EMAIL_PROVIDER === "smtp" ? smtp : sandbox, m);

/** Alerte pour l'équipe : envoyée seulement si ALERT_EMAIL est défini. */
export const sendAlertEmail = async (text: string) => {
  const to = env().ALERT_EMAIL;
  if (to) await sendEmail({ to, subject: "TrustDeal : alerte de sécurité", body: `${text}. Ouvre l'administration pour vérifier.`, link: `${env().APP_URL}/admin` });
};

/** SMS : aucun fournisseur réel branché. Ajouter ici un adaptateur respectant MessageProvider. */
export const smsAvailable = () => env().SMS_PROVIDER !== "none";
export const sendSms = (m: Message) => deliver("SMS", sandbox, m);
