"use server";

import { z } from "zod";

import type { ActionResult } from "@/lib/action-result";
import { runAction } from "@/modules/shared/action-wrapper";
import { requireActionUser } from "@/modules/auth/guards";

import { createAuthorisedDownload } from "./slips.service";

const slipDownloadSchema = z.object({
  attemptId: z.string().uuid(),
  revisionId: z.string().uuid().optional(),
});

export async function getSlipUrlAction(
  attemptId: string,
  revisionId?: string,
): Promise<ActionResult<{ url: string }>> {
  return runAction({
    name: "slip.download",
    authorize: async () => {
      const user = await requireActionUser();
      return { actorId: user.id };
    },
    execute: async () => {
      const user = await requireActionUser();
      const input = slipDownloadSchema.parse({ attemptId, revisionId });
      const url = await createAuthorisedDownload(input.attemptId, user, input.revisionId);
      return { url };
    },
  });
}
