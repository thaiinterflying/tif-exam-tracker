import type { Metadata } from "next";
import { Inbox, TriangleAlert } from "lucide-react";

import { EmptyState } from "@/components/app/empty-state";
import { ErrorState } from "@/components/app/error-state";
import { FormField } from "@/components/app/form-field";
import { KpiCard } from "@/components/app/kpi-card";
import { PageHeader } from "@/components/app/page-header";
import { ProgressBar } from "@/components/app/progress-bar";
import { ResultBadge } from "@/components/app/result-badge";
import { StatusBadge } from "@/components/app/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { ToastDemo } from "@/components/app/toast-demo";

export const metadata: Metadata = { title: "Design system" };

// See /forbidden: without per-request rendering the middleware nonce is missing and
// the CSP blocks every script on this page.
export const dynamic = "force-dynamic";

export default function DesignPage() {
  return (
    <main id="main" className="mx-auto w-full max-w-5xl space-y-10 px-4 py-10 sm:px-6">
      <PageHeader
        title="Design system"
        description="Internal gallery for the approved tokens and primitives. This page is not linked from navigation."
      />

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Buttons</h2>
        <div className="flex flex-wrap items-center gap-2">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Destructive</Button>
          <Button variant="link">Link</Button>
          <Button disabled>Disabled</Button>
          <Button size="sm">Small</Button>
          <Button size="lg">Large</Button>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Form controls</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              id="gallery-email"
              label="Email"
              required
              hint="Use the institutional address."
            >
              <Input id="gallery-email" type="email" placeholder="name@tif.ac.th" />
            </FormField>
            <FormField
              id="gallery-note"
              label="Note"
              error="Notes must be 2,000 characters or fewer."
            >
              <Textarea
                id="gallery-note"
                aria-invalid="true"
                aria-describedby="gallery-note-error"
              />
            </FormField>
            <div className="flex items-center gap-2">
              <Checkbox id="gallery-check" />
              <Label htmlFor="gallery-check">Student identity matches the submission</Label>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Badges and metrics</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status="awaiting_verification" />
              <StatusBadge status="verified" />
              <StatusBadge status="returned" />
              <StatusBadge status="archived" />
              <ResultBadge result="pass" score={82} />
              <ResultBadge result="fail" />
              <Badge variant="outline">Neutral</Badge>
            </div>
            <ProgressBar label="Verified progress" value={3} total={13} />
            <KpiCard label="Awaiting verification" value={12} hint="Oldest 3 days" />
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Empty state</CardTitle>
          </CardHeader>
          <CardContent>
            <EmptyState
              icon={Inbox}
              title="No submissions are waiting"
              description="Nothing needs verification right now."
              action={<Button variant="outline">Open records</Button>}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Error state</CardTitle>
          </CardHeader>
          <CardContent>
            <ErrorState
              title="The Result Slip could not be loaded"
              description="Try again. The record is unchanged."
              requestId="req_01J0000000000000000000000"
              action={<Button variant="outline">Try again</Button>}
            />
          </CardContent>
        </Card>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Dialog and loading</h2>
        <div className="flex flex-wrap items-center gap-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">Open dialog</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Confirm decision</DialogTitle>
                <DialogDescription>
                  This demonstrates the focus trap, Escape handling and footer layout.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="outline">Cancel</Button>
                <Button>Confirm</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <div className="flex items-center gap-2">
            <Skeleton className="h-10 w-40" />
            <Skeleton className="h-10 w-24" />
          </div>
          <ToastDemo />
          <span className="text-muted-foreground inline-flex items-center gap-1 text-xs">
            <TriangleAlert aria-hidden="true" className="size-3.5" />
            Reduced motion is respected globally.
          </span>
        </div>
      </section>
    </main>
  );
}
