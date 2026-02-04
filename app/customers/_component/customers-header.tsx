"use client";

import { useRouter } from "next/navigation";
import { clearAuth } from "@/lib/auth";

type Props = {
  title?: string;
};

export default function CustomersHeader({ title = "KOSIGN" }: Props) {
  const router = useRouter();

  return (
    <div className="flex items-center justify-between gap-4">
      <h1 className="text-4xl font-bold text-[#004a75] tracking-tight">{title}</h1>

      <button
        type="button"
        onClick={() => {
          clearAuth();
          router.push("/login");
        }}
        className="inline-flex !border-red-600 items-center justify-center rounded-2xl border border-zinc-200 bg-white px-4 py-2 text-sm font-semibold text-zinc-900 transition hover:bg-red-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:hover:bg-zinc-900"
      >
        <span className="text-red-600">Sign out</span>
      </button>
    </div>
  );
}
