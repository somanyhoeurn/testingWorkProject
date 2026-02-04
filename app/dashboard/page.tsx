"use client";

import { useEffect } from "react";
import Link from "next/link";
import { clearAuth, getExpiresAt, getRoles, getToken, isTokenExpired } from "../../lib/auth";
import { useRouter } from "next/navigation";

export default function DashboardPage() {
  const router = useRouter();
  const token = getToken();
  const roles = getRoles();
  const expiresAt = getExpiresAt();

  useEffect(() => {
    if (!token || isTokenExpired(expiresAt)) {
      clearAuth();
      router.replace("/login");
      return;
    }

    const msRemaining = expiresAt ? expiresAt - Date.now() : null;
    if (!msRemaining || msRemaining <= 0) return;

    const id = window.setTimeout(() => {
      clearAuth();
      router.replace("/login");
    }, msRemaining);

    return () => window.clearTimeout(id);
  }, [router, token, expiresAt]);

  return (
    <div className="min-h-screen bg-zinc-50 px-4 py-10 text-zinc-900 dark:bg-black dark:text-zinc-50">
      <div className="mx-auto w-full max-w-3xl rounded-3xl bg-white p-8 shadow-sm ring-1 ring-zinc-200 dark:bg-zinc-950 dark:ring-zinc-800">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              You are signed in. This is a placeholder page.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              clearAuth();
              router.push("/login");
            }}
            className="inline-flex items-center justify-center rounded-2xl border border-zinc-200 bg-white px-4 py-2 text-sm font-semibold text-zinc-900 transition hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:hover:bg-zinc-900"
          >
            Sign out
          </button>
        </div>

        <div className="mt-6 grid gap-4">
          <div className="rounded-2xl bg-zinc-50 p-4 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
            <div className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">Stored token</div>
            <div className="mt-2 break-all font-mono text-xs text-zinc-600 dark:text-zinc-400">
              {token ?? "(none)"}
            </div>
          </div>

          <div className="rounded-2xl bg-zinc-50 p-4 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
            <div className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">Stored roles</div>
            <div className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
              {roles.length ? roles.join(", ") : "(none)"}
            </div>
          </div>

          <div className="text-sm">
            <Link
              href="/login"
              className="font-semibold text-zinc-900 underline-offset-4 hover:underline dark:text-zinc-50"
            >
              Go back to Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
