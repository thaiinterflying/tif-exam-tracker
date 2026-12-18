"use client";

import { Button } from "@/components/ui/button";

export default function CorrectionError({ reset }: { reset: () => void }): React.JSX.Element {
  return (
    <div className="grid justify-items-start gap-3" role="alert">
      <p>The returned result could not be loaded.</p>
      <Button type="button" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
