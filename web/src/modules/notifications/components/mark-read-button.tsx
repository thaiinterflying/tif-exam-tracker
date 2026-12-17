"use client";

import { useActionState } from "react";
import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { idleFormState } from "@/lib/form-state";
import { markNotificationReadAction } from "@/modules/notifications/notifications.actions";

export function MarkReadButton({ notificationId }: { notificationId: string }) {
  const [state, action] = useActionState(markNotificationReadAction, idleFormState);

  return (
    <form action={action}>
      <input type="hidden" name="notificationId" value={notificationId} />
      <Button type="submit" variant="outline" size="sm" disabled={state.status === "success"}>
        <Check aria-hidden="true" />
        {state.status === "success" ? "Read" : "Mark as read"}
      </Button>
    </form>
  );
}
