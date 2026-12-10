import "server-only";
import nodemailer from "nodemailer";

// Sends the sign-in code by email. This is the only email the app sends,
// and only to a coach who asked for a code.
//
// Set in ".env" (any mail service that offers SMTP, such as a Gmail mailbox):
//   SMTP_HOST, SMTP_PORT (587 usually), SMTP_USER, SMTP_PASS, MAIL_FROM
// In development without these, the code is printed in the app's terminal
// (the Docker window) instead of being sent.

export function mailConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST);
}

export async function sendMail(to: string, subject: string, text: string, devLine?: string): Promise<void> {
  if (!mailConfigured()) {
    if (process.env.NODE_ENV === "production") throw new Error("Email sending is not configured on the server (SMTP_HOST is empty).");
    // The terminal shows English only, so print the short English line when there is one.
    console.log(`\n==> Email to ${to} (development, not really sent): ${devLine ?? subject}\n`);
    return;
  }
  const port = Number(process.env.SMTP_PORT || 587);
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  const html = `<div dir="rtl" style="font-family: Arial, sans-serif; font-size: 16px">${text
    .split("\n")
    .map((line) => line.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c]!))
    .join("<br>")}</div>`;
  await transport.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, text, html });
}
