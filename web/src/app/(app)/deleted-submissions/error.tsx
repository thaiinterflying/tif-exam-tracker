"use client";

import { Button } from "@/components/ui/button";

export default function DeletedSubmissionsError({
  reset,
}: {
  reset: () => void;
}): React.JSX.Element {
  return (
    <div role="alert" className="grid justify-items-start gap-3">
      <p>Deleted submissions could not be loaded.</p>
      <Button type="button" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
