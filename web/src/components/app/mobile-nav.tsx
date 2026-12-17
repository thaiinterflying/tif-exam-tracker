"use client";

import { Menu, X } from "lucide-react";
import { useState } from "react";

import { AppSidebar } from "@/components/app/app-sidebar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { VisuallyHidden } from "radix-ui";
import type { AppRole } from "@/modules/auth/roles";

export function MobileNav({
  role,
  studentSubmission = false,
}: {
  role: AppRole;
  studentSubmission?: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open navigation menu">
          <Menu aria-hidden="true" />
        </Button>
      </DialogTrigger>
      <DialogContent
        className="top-0 left-0 h-dvh max-h-none w-[280px] max-w-[85vw] translate-x-0 translate-y-0 rounded-none bg-sidebar p-0 text-sidebar-foreground ring-0"
        showCloseButton={false}
        aria-describedby={undefined}
      >
        <DialogTitle asChild>
          <VisuallyHidden.Root>Navigation</VisuallyHidden.Root>
        </DialogTitle>
        <div className="flex h-full flex-col">
          <div className="flex justify-end p-2">
            <Button
              variant="ghost"
              size="icon"
              className="text-sidebar-foreground hover:bg-sidebar-accent"
              aria-label="Close navigation menu"
              onClick={() => setOpen(false)}
            >
              <X aria-hidden="true" />
            </Button>
          </div>
          <div className="min-h-0 flex-1" onClick={() => setOpen(false)}>
            <AppSidebar role={role} studentSubmission={studentSubmission} />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
