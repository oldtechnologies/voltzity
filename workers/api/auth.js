/**
 * Better Auth server factory for Cloudflare Workers + D1 (`voltzity-db`).
 * Sends 6-digit OTP emails via Brevo HTTP API ONLY for custom email sign-up verification.
 */

import { betterAuth } from 'better-auth';
import { bearer, emailOTP, username } from 'better-auth/plugins';
import { sendVerificationOtpEmail } from './brevo.js';

export const TRUSTED_ORIGINS = [
  'https://voltzity.com',
  'https://www.voltzity.com',
  'tauri://localhost',
  'http://tauri.localhost',
  'https://tauri.localhost',
  'http://localhost:1420',
  'http://127.0.0.1:1420',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];

export function createAuth(env, ctx) {
  return betterAuth({
    database: env.DB,
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL || 'https://voltzity.com',
    basePath: '/api/auth',
    trustedOrigins: TRUSTED_ORIGINS,
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
      autoSignIn: true,
    },
    user: {
      additionalFields: {
        role: {
          type: 'string',
          defaultValue: 'free',
          input: false,
        },
        hasChangedUsername: {
          type: 'boolean',
          defaultValue: false,
          input: false,
        },
      },
    },
    plugins: [
      bearer(),
      username({
        minUsernameLength: 4,
        maxUsernameLength: 7,
      }),
      emailOTP({
        otpLength: 6,
        expiresIn: 600,
        sendVerificationOnSignUp: true,
        async sendVerificationOTP({ email, otp, type }) {
          if (type !== 'email-verification') return;
          const sendPromise = sendVerificationOtpEmail(env, email, '', otp);
          if (ctx && typeof ctx.waitUntil === 'function') {
            ctx.waitUntil(sendPromise);
          } else {
            await sendPromise;
          }
        },
      }),
    ],
  });
}
