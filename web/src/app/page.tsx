import { redirect } from "next/navigation";

import { auth } from "@/modules/auth";
import { defaultLandingFor } from "@/modules/auth/policy";
import { isAppRole } from "@/modules/auth/roles";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  if (isAppRole(session.user.role)) {
    redirect(defaultLandingFor(session.user.role));
  }

  redirect("/sign-in");
}
