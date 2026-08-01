import nodemailer from "nodemailer";

let transporter: nodemailer.Transporter | null = null;

function getTransporter() {
  if (transporter) return transporter;

  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT ?? 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    throw new Error(
      "SMTP is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS in .env.local.",
    );
  }

  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  return transporter;
}

/**
 * Outreach message bodies are generated with a leading "Subject: ..." line
 * (see lib/outreach.ts). This splits that out into a real email subject +
 * body so it round-trips whether the message is copy-pasted or sent via SMTP.
 */
function splitSubjectAndBody(message: string): { subject: string; text: string } {
  const match = message.match(/^Subject:\s*(.+)\n+([\s\S]*)$/);
  if (match) {
    return { subject: match[1].trim(), text: match[2].trim() };
  }
  return { subject: "A quick idea for your business", text: message };
}

export async function sendOutreachEmail(to: string, message: string) {
  const from = process.env.SMTP_FROM ?? process.env.SMTP_USER;
  const { subject, text } = splitSubjectAndBody(message);
  const t = getTransporter();
  await t.sendMail({ from, to, subject, text });
}
