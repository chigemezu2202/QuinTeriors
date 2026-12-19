import { z } from 'zod';

export function recoveryConfig() {
    const apiKey = process.env.RESEND_API_KEY?.trim();
    const from = process.env.RESEND_FROM_EMAIL?.trim();
    const client = process.env.CLIENT_URL?.trim();
    if (!apiKey || !from || !z.string().email().safeParse(from).success || !client) return null;

    // Never derive an email link from the incoming Host or Origin header.
    if (!URL.canParse(client)) return null;
    const url = new URL(client);
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) return null;
    return { apiKey, from, origin: url.origin };
}

type MailConfig = NonNullable<ReturnType<typeof recoveryConfig>>;

async function send(config: MailConfig, to: string, subject: string, text: string, html?: string) {
    const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        redirect: 'error',
        headers: {
            Authorization: `Bearer ${config.apiKey}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            from: `QuinTeriors <${config.from}>`, to: [to], subject, text, html,
        }),
        signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error(`Resend returned HTTP ${response.status}`);
}

export function sendResetLink(config: MailConfig, email: string, token: string) {
    const link = new URL('/reset-password', config.origin);
    link.hash = new URLSearchParams({ token }).toString();
    const subject = 'Reset your QuinTeriors password';
    const intro = 'Use this single-use link within 15 minutes to reset your administrator password.';
    const footer = 'If you did not request this, you can ignore this email. Your password has not changed.';
    return send(config, email, subject, `${subject}\n\n${intro}\n${link.href}\n\n${footer}`,
        `<div style="margin:auto;max-width:480px;font:16px/1.6 Arial,sans-serif;color:#202d27">
            <div style="background:#233932;color:#f1d9b4;padding:24px;font:30px Georgia,serif">QuinTeriors</div>
            <div style="padding:24px;border:1px solid #dedfd9">
              <h1 style="margin:0;font:28px Georgia,serif">Reset your password</h1>
              <p>${intro}</p>
              <a style="display:inline-block;padding:12px 20px;background:#f1d9b4;color:#172521;border-radius:8px;text-decoration:none;font-weight:bold"
                 href="${link.href}">Reset password</a>
              <p style="font-size:14px;color:#5f6d65">${footer}</p>
            </div>
        </div>`);
}

export function sendPasswordChanged(config: MailConfig, email: string) {
    return send(config, email, 'Your QuinTeriors password was changed',
        'Your administrator password changed. You have been signed out on all devices. ' +
        'If this was not you, contact a super admin immediately.');
}

export function sendEmailVerification(config: MailConfig, email: string, token: string) {
    const link = new URL('/verify-email', config.origin);
    link.hash = new URLSearchParams({ token }).toString();
    return send(config, email, 'Verify your new QuinTeriors email',
        'Open this link within 15 minutes to confirm your new sign-in email. Stay signed in until you confirm.' +
        `\n\n${link.href}\n\nIf you did not request this change, ignore this message.`);
}

export function notifyPreviousEmail(config: MailConfig, email: string) {
    return send(config, email, 'Your QuinTeriors sign-in email changed',
        'Your administrator email was changed and all devices were signed out. ' +
        'If you did not request this change, contact a super admin immediately.');
}

export function sendVerificationCode(config: MailConfig, email: string, code: string) {
    return send(config, email, 'Verify your QuinTeriors administrator email',
        `Sign in to the QuinTeriors workspace and enter this verification code: ${code}\n\n` +
        'This code expires in 15 minutes. Never share it. If you did not expect an administrator account, ignore this email.');
}
