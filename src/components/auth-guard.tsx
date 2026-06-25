"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useOmniOpsStore } from "@/lib/store";

const PUBLIC_PATHS = ["/login"];

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useOmniOpsStore();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const isPublic = PUBLIC_PATHS.some((p) => pathname?.startsWith(p));
    if (!isAuthenticated && !isPublic) {
      router.push("/login");
    }
  }, [isAuthenticated, pathname, router]);

  return <>{children}</>;
}
