"use client";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";

export function ToastDemo() {
  return (
    <Button
      variant="outline"
      onClick={() =>
        toast.success("Saved", {
          description: "The record was saved. This is a gallery demonstration.",
        })
      }
    >
      Show success toast
    </Button>
  );
}
