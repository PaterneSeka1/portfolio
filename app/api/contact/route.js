import { NextResponse, after } from "next/server";
import nodemailer from "nodemailer";
import { contactSchema } from "@/features/messages/domain/validation";
import { createContactMessage } from "@/features/messages/server/contact";
import { getDictionary } from "@/shared/i18n";
import { createHash } from "node:crypto";
import { prisma } from "@/server/db/prisma";
import { hit, pruneExpired } from "@/server/security/rate-limit";
import { clientIp } from "@/server/http/client-ip";

/** Body read before parsing is capped (audit S12). */
const MAX_BODY_BYTES = 16 * 1024;
const PER_IP = { limit: 5, windowMs: 10 * 60 * 1000 };
const GLOBAL = { limit: 60, windowMs: 60 * 60 * 1000 };
const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;

async function readLimitedJson(req) {
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > MAX_BODY_BYTES) return { tooLarge: true };
  const reader = req.body?.getReader();
  if (!reader) return { body: null };
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel().catch(() => null);
      return { tooLarge: true };
    }
    chunks.push(value);
  }
  try {
    return { body: JSON.parse(Buffer.concat(chunks).toString("utf8")) };
  } catch {
    return { body: null };
  }
}

const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export async function POST(req) {
  const { body, tooLarge } = await readLimitedJson(req);
  if (tooLarge) return NextResponse.json({ message: "Message trop long" }, { status: 413 });
  if (!body || typeof body !== "object") return NextResponse.json({ message: "Requête invalide" }, { status: 400 });

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Données invalides", errors: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  // Honeypot: a filled hidden field means the submission came from a bot (nothing stored or sent).
  if (parsed.data.website?.trim()) {
    return NextResponse.json({ message: "Message envoyé" }, { status: 200 });
  }

  // Limits shared by every instance: per client and global (quota of e-mails / push).
  const ip = clientIp(req.headers);
  const [perIp, global] = await Promise.all([hit(`contact:${ip}`, PER_IP.windowMs), hit("contact:all", GLOBAL.windowMs)]).catch(() => [null, null]);
  if ((perIp && perIp.count > PER_IP.limit) || (global && global.count > GLOBAL.limit)) {
    return NextResponse.json({ message: "Trop de messages envoyés. Réessayez plus tard." }, { status: 429, headers: { "Retry-After": "600" } });
  }
  after(() => pruneExpired().catch(() => null));

  const { name, email, company, projectType, message, project, locale } = parsed.data;
  // Stored with the French label so the admin inbox stays readable.
  const projectTypeLabel = getDictionary("fr").contact.projectTypes[projectType] ?? projectType;
  const fullMessage = project ? `[${project}] ${message}` : message;
  // Double submission (double click, retry): stored and notified once.
  const fingerprint = createHash("sha256").update(`${email.toLowerCase()}\n${fullMessage.trim()}`).digest("hex");
  const duplicate = await prisma.contactMessage
    .findFirst({ where: { fingerprint, createdAt: { gte: new Date(Date.now() - DUPLICATE_WINDOW_MS) } }, select: { id: true } })
    .catch(() => null);
  if (duplicate) return NextResponse.json({ message: "Message envoyé" }, { status: 200 });

  try {
    await createContactMessage({ name, email, company, projectType: projectTypeLabel, message: fullMessage, fingerprint });
  } catch (error) {
    console.error("Contact message could not be stored:", error);
    return NextResponse.json({ message: "Échec de l'envoi du message" }, { status: 500 });
  }

  // PS Admin push notification, after the response (generic text: no name, no content).
  after(async () => {
    const { notifySafely } = await import("@/features/notifications/server/send.js");
    const { countUnreadMessages } = await import("@/features/messages/server/db.js");
    await notifySafely("message.new", { count: await countUnreadMessages().catch(() => 1) });
  });

  if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    try {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
      });

      await transporter.sendMail({
        from: `Portfolio <${process.env.EMAIL_USER}>`,
        replyTo: email,
        to: process.env.EMAIL_USER,
        subject: `Nouvelle demande de contact — ${name.replace(/[\r\n]+/g, " ")}`,
        text: [
          `Nom : ${name}`,
          `E-mail : ${email}`,
          `Entreprise : ${company || "—"}`,
          `Type de projet : ${projectTypeLabel}`,
          `Projet cité : ${project || "—"}`,
          `Langue : ${locale || "fr"}`,
          "",
          message,
        ].join("\n"),
        html: `
          <h2>Nouvelle demande de contact</h2>
          <p><strong>Nom :</strong> ${escapeHtml(name)}</p>
          <p><strong>E-mail :</strong> ${escapeHtml(email)}</p>
          <p><strong>Entreprise :</strong> ${escapeHtml(company || "—")}</p>
          <p><strong>Type de projet :</strong> ${escapeHtml(projectTypeLabel)}</p>
          <p><strong>Projet cité :</strong> ${escapeHtml(project || "—")}</p>
          <p><strong>Langue :</strong> ${escapeHtml(locale || "fr")}</p>
          <p><strong>Message :</strong></p>
          <p style="white-space:pre-line">${escapeHtml(message)}</p>
        `,
      });
    } catch (error) {
      // The message is already saved in the admin inbox: do not fail the request.
      console.error("Contact notification email failed:", error);
    }
  }

  return NextResponse.json({ message: "Message envoyé" }, { status: 200 });
}
