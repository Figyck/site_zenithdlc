import { config } from "@/config"

export interface SendEmailParams {
  to: string
  subject: string
  html: string
}

export async function sendEmail(params: SendEmailParams): Promise<void> {
  if (process.env.NODE_ENV === "development") {
    console.log(`[DEV EMAIL] To: ${params.to}, Subject: ${params.subject}`)
    return
  }

  const nodemailer = await import("nodemailer").catch(() => null)
  if (!nodemailer) {
    console.warn("Nodemailer not available. Email not sent.")
    return
  }

  const transporter = nodemailer.default.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || "587"),
    secure: process.env.SMTP_PORT === "465",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD,
    },
  })

  await transporter.sendMail({
    from: process.env.SMTP_FROM || `noreply@${new URL(config.app.url).hostname}`,
    to: params.to,
    subject: params.subject,
    html: params.html,
  })
}

export function createPasswordResetEmail(token: string): string {
  const resetUrl = `${config.app.url}/auth/reset-password?token=${token}`
  return `
    <h1>Password Reset</h1>
    <p>Click the link below to reset your password:</p>
    <a href="${resetUrl}">${resetUrl}</a>
    <p>This link expires in 1 hour.</p>
    <p>If you didn't request this, ignore this email.</p>
  `
}

export function createVerificationEmail(token: string): string {
  const verifyUrl = `${config.app.url}/auth/verify?token=${token}`
  return `
    <h1>Email Verification</h1>
    <p>Click the link below to verify your email:</p>
    <a href="${verifyUrl}">${verifyUrl}</a>
    <p>This link expires in 24 hours.</p>
  `
}
