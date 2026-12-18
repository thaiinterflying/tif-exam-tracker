"use client";

import {
  createContext,
  useContext,
  useLayoutEffect,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";

type Breadcrumb = { pathname: string; label: string };

const BreadcrumbContext = createContext<{
  breadcrumb: Breadcrumb | null;
  setBreadcrumb: Dispatch<SetStateAction<Breadcrumb | null>>;
} | null>(null);

export function BreadcrumbProvider({ children }: { children: ReactNode }): ReactNode {
  const [breadcrumb, setBreadcrumb] = useState<Breadcrumb | null>(null);

  return (
    <BreadcrumbContext.Provider value={{ breadcrumb, setBreadcrumb }}>
      {children}
    </BreadcrumbContext.Provider>
  );
}

export function useBreadcrumbLabel(pathname: string): string | undefined {
  const breadcrumb = useContext(BreadcrumbContext)?.breadcrumb;
  return breadcrumb?.pathname === pathname.replace(/\/$/, "") ? breadcrumb.label : undefined;
}

export function VerificationBreadcrumb({
  attemptId,
  studentNumber,
  attemptNo,
}: {
  attemptId: string;
  studentNumber: string;
  attemptNo: number;
}): null {
  const setBreadcrumb = useContext(BreadcrumbContext)?.setBreadcrumb;

  useLayoutEffect(() => {
    if (!setBreadcrumb) return;

    const breadcrumb = {
      pathname: `/verification/${encodeURIComponent(attemptId)}`,
      label: `${studentNumber} · Attempt ${attemptNo}`,
    };
    setBreadcrumb(breadcrumb);
    return () => {
      setBreadcrumb((current) => (current === breadcrumb ? null : current));
    };
  }, [attemptId, studentNumber, attemptNo, setBreadcrumb]);

  return null;
}
