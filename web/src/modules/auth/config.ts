import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { CredentialsSignin, type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";

import { users } from "@/db/schema";
import { db } from "@/lib/db";
import { checkRateLimit, recordRateLimitFailure, resetRateLimit } from "@/lib/rate-limit";
import { isStudentPortalEnabled } from "@/modules/student-portal/portal-settings";

import { verifyDummyPassword, verifyPassword } from "./password";
import { isAppRole } from "./roles";

const credentialsSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(128),
  audience: z.enum(["staff", "student"]).default("staff"),
});

async function clientIp(): Promise<string> {
  try {
    const requestHeaders = await headers();
    const forwarded = requestHeaders.get("x-forwarded-for");
    return forwarded?.split(",")[0]?.trim() || "unknown";
  } catch {
    return "unknown";
  }
}

export const authConfig = {
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60,
    updateAge: 15 * 60,
  },
  pages: {
    signIn: "/sign-in",
  },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        audience: { label: "Audience", type: "text" },
      },
      async authorize(rawCredentials) {
        const parsed = credentialsSchema.safeParse(rawCredentials);
        if (!parsed.success) return null;

        const email = parsed.data.email.trim().toLowerCase();
        const ip = await clientIp();

        const emailKey = `signin:email:${email}`;
        const ipKey = `signin:ip:${ip}`;

        const [emailLimit, ipLimit] = await Promise.all([
          checkRateLimit(emailKey, 5, 15 * 60 * 1000),
          checkRateLimit(ipKey, 20, 15 * 60 * 1000),
        ]);

        if (!emailLimit.allowed || !ipLimit.allowed) return null;

        const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
        const user = rows[0];

        if (!user || !user.isActive) {
          await verifyDummyPassword();
          await Promise.all([recordRateLimitFailure(emailKey), recordRateLimitFailure(ipKey)]);
          return null;
        }

        const valid = await verifyPassword(user.passwordHash, parsed.data.password);
        if (!valid) {
          await Promise.all([recordRateLimitFailure(emailKey), recordRateLimitFailure(ipKey)]);
          return null;
        }

        await resetRateLimit(emailKey);

        // The two sign-in pages are separate: staff/administrator accounts only on the
        // staff page, student accounts only on the student page (DC-013). The password was
        // correct, so this is not counted as a credential failure.
        if (parsed.data.audience === "staff" && user.role === "student") {
          const wrongPortal = new CredentialsSignin();
          wrongPortal.code = "wrong_portal_staff";
          throw wrongPortal;
        }

        if (parsed.data.audience === "student" && user.role !== "student") {
          const wrongPortal = new CredentialsSignin();
          wrongPortal.code = "wrong_portal_student";
          throw wrongPortal;
        }

        if (user.role === "student" && !(await isStudentPortalEnabled())) {
          const disabled = new CredentialsSignin();
          disabled.code = "student_portal_disabled";
          throw disabled;
        }

        await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          mustChangePassword: user.mustChangePassword,
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        if (typeof user.id === "string") token.id = user.id;
        if (isAppRole(user.role)) token.role = user.role;
        token.mustChangePassword = user.mustChangePassword;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = typeof token.id === "string" ? token.id : "";
        session.user.role = isAppRole(token.role) ? token.role : "student";
        session.user.mustChangePassword = token.mustChangePassword === true;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
