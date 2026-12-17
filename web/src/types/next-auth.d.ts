import type { DefaultSession } from "next-auth";

import type { AppRole } from "@/modules/auth/roles";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: AppRole;
      mustChangePassword: boolean;
    } & DefaultSession["user"];
  }

  interface User {
    role: AppRole;
    mustChangePassword: boolean;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: AppRole;
    mustChangePassword?: boolean;
  }
}
