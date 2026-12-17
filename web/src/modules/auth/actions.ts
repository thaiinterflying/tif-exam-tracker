"use server";

import { AuthError, CredentialsSignin } from "next-auth";
import { eq } from "drizzle-orm";

import { users } from "@/db/schema";
import { db } from "@/lib/db";
import { logger } from "@/lib/logger";

import { auth, signIn, signOut } from "./index";

export type SignInState = { error?: string };

const GENERIC_CREDENTIALS_ERROR = "Email or password is incorrect.";

function safeCallbackUrl(value: string): string {
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return "/";
  }
  return value;
}

/**
 * Credentials sign-in through a Server Action. Auth.js throws a redirect on success, so
 * only authentication failures are converted into form state (BR-034, BR-036).
 */
export async function signInAction(
  _previous: SignInState,
  formData: FormData,
): Promise<SignInState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");
  const audience = formData.get("audience") === "student" ? "student" : "staff";
  const callbackUrl = safeCallbackUrl(String(formData.get("callbackUrl") ?? "/"));

  // Redirect straight to the forced password change. Letting the app layout redirect
  // after this action leaves the client on a blank streamed page (DC-006).
  const accountRows = await db
    .select({ mustChangePassword: users.mustChangePassword, isActive: users.isActive })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  const redirectTo =
    accountRows[0]?.isActive && accountRows[0].mustChangePassword
      ? "/settings/profile?force=1"
      : callbackUrl;

  try {
    await signIn("credentials", { email, password, audience, redirectTo });
    return {};
  } catch (error) {
    if (error instanceof CredentialsSignin) {
      if (error.code === "student_portal_disabled") {
        return {
          error: "Student sign-in is currently disabled. Contact the administrator.",
        };
      }

      if (error.code === "wrong_portal_staff") {
        return {
          error: "This page is for staff and administrators. Use the student sign-in page.",
        };
      }

      if (error.code === "wrong_portal_student") {
        return {
          error: "This page is for students. Use the staff sign-in page.",
        };
      }
    }

    if (error instanceof AuthError) {
      if (error.type === "CredentialsSignin") {
        return { error: GENERIC_CREDENTIALS_ERROR };
      }

      logger.warn("auth.sign_in_failed", { errorCode: error.type });
      return { error: "Sign-in could not be completed. Try again." };
    }

    throw error;
  }
}

export async function signOutAction(): Promise<void> {
  const session = await auth();
  const redirectTo =
    session?.user?.role === "student" ? "/student/sign-in?signedOut=1" : "/sign-in?signedOut=1";
  await signOut({ redirectTo });
}
