"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import type { ApiError } from "@/lib/auth";
import { extractToken, saveAuth } from "@/lib/auth";
import { login } from "@/service/auth-service";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";

type Banner = {
  kind: "error" | "success";
  message: string;
};

function friendlyError(err: unknown): string {
  const e = err as Partial<ApiError> | undefined;
  const status = typeof e?.status === "number" ? e.status : undefined;

  if (status === 401) return "Invalid username or password.";
  if (status === 403) return "You don’t have permission to access this.";
  if (status === 400) return e?.message || "Please check your inputs and try again.";

  if (typeof e?.message === "string" && e.message.trim().length > 0) return e.message;
  return "Something went wrong. Please try again.";
}

const loginSchema = z.object({
  username: z.string().trim().min(1, "Username is required."),
  password: z.string().min(1, "Password is required."),
});

type LoginValues = z.infer<typeof loginSchema>;

type LoginFormProps = {
  registered?: boolean;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export default function LoginForm({ registered }: LoginFormProps) {
  const router = useRouter();
  const [banner, setBanner] = useState<Banner | null>(null);

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
    mode: "onSubmit",
  });

  async function onSubmit(values: LoginValues) {
    setBanner(null);
    try {
      const payload = await login({ username: values.username.trim(), password: values.password });
      const token = extractToken(payload);

      if (!token) {
        throw { status: 500, message: "Login succeeded but no token was returned." } satisfies ApiError;
      }

      const roles = Array.isArray(payload.data?.user?.roles) ? payload.data.user.roles : undefined;
      const expiresInSeconds = typeof payload.data?.expiresIn === "number" ? payload.data.expiresIn : null;
      const expiresAt = expiresInSeconds ? Date.now() + expiresInSeconds * 1000 : undefined;
      saveAuth(token, roles, expiresAt);
      router.push("/customers");
    } catch (err) {
      const e = err as Partial<ApiError>;
      const details = (e as { details?: unknown }).details;
      const envelope = isRecord(details) ? details : null;
      const fieldBag = isRecord(envelope?.data) ? envelope?.data : null;

      const fieldKeys = fieldBag ? Object.keys(fieldBag) : [];
      if (fieldBag && fieldKeys.length > 0) {
        for (const key of fieldKeys) {
          const msg = fieldBag[key];
          if (typeof msg === "string") {
            form.setError(key as keyof LoginValues, { type: "server", message: msg });
          }
        }
        return;
      }

      setBanner({ kind: "error", message: friendlyError(err) });
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-50 to-white px-4 py-10 text-zinc-900 dark:from-zinc-950 dark:to-black dark:text-zinc-50">
      <div className="mx-auto w-full max-w-md">
        <Card className="rounded-3xl">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-semibold tracking-tight">Sign in</CardTitle>
            <div className="text-sm text-zinc-600 dark:text-zinc-400">
              Don’t have an account?{" "}
              <Link
                href="/register"
                className="font-semibold text-zinc-900 underline-offset-4 hover:underline dark:text-zinc-50"
              >
                Create one
              </Link>
              .
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            {(banner || registered) && (
              <Alert variant={registered ? "success" : banner?.kind === "success" ? "success" : "destructive"}>
                <AlertDescription>
                  {registered ? "Account created. You can now sign in." : banner?.message}
                </AlertDescription>
              </Alert>
            )}

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Username</FormLabel>
                      <FormControl>
                        <Input autoComplete="username" placeholder="Your username" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          autoComplete="current-password"
                          placeholder="Your password"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button type="submit" className="w-full rounded-xl h-11" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? "Signing in..." : "Sign in"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
