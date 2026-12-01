"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

export function BackButton() {
  const router = useRouter();

  const handleBack = () => {
    if (window.history.length > 1) {
      router.back();
      return;
    }

    const hasToken = typeof window !== "undefined" && Boolean(localStorage.getItem("token"));
    router.push(hasToken ? "/dashboard" : "/landing");
  };

  return (
    <button
      type="button"
      onClick={handleBack}
      className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-primary-foreground"
    >
      <ArrowLeft className="h-4 w-4" />
      Back
    </button>
  );
}
