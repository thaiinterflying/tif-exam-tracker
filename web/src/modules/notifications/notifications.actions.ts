"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { toFormState, type FormState } from "@/lib/form-state";
import { runAction } from "@/modules/shared/action-wrapper";
import { requireActionUser } from "@/modules/auth/guards";

import { markOwnNotificationRead } from "./notifications.repository";

const schema = z.object({ notificationId: z.string().uuid() });

export async function markNotificationReadAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const result = await runAction({
    name: "notification.mark_read",
    authorize: async () => {
      const user = await requireActionUser();
      return { actorId: user.id };
    },
    execute: async () => {
      const user = await requireActionUser();
      const parsed = schema.safeParse({
        notificationId: String(formData.get("notificationId") ?? ""),
      });
      if (!parsed.success) throw parsed.error;
      const updated = await markOwnNotificationRead(parsed.data.notificationId, user.id);
      return { updated };
    },
  });

  if (result.ok) {
    revalidatePath("/notifications");
    revalidatePath("/dashboard");
  }

  return toFormState(result);
}
