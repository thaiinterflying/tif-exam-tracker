"use server";

import type { ActionResult } from "@/lib/action-result";
import { runAction } from "@/modules/shared/action-wrapper";
import { requireActionUser } from "@/modules/auth/guards";

import { createAuthorisedDownload } from "./slips.service";

export async function getSlipUrlAction(attemptId: string): Promise<ActionResult<{ url: string }>> {
  return runAction({
    name: "slip.download",
    authorize: async () => {
      const user = await requireActionUser();
      return { actorId: user.id };
    },
    execute: async () => {
      const user = await requireActionUser();
      const url = await createAuthorisedDownload(attemptId, user);
      return { url };
    },
  });
}
