"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type LogoutButtonProps = {
  className?: string;
};

export function LogoutButton({ className }: LogoutButtonProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function onLogout() {
    setPending(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/signin");
      router.refresh();
      setPending(false);
    }
  }

  return (
    <button type="button" className={className} onClick={onLogout} disabled={pending}>
      {pending ? "Signing out..." : "Sign out"}
    </button>
  );
}