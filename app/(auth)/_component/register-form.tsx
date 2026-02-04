"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import type { ApiError, Role } from "@/lib/auth";
import { register } from "@/service/auth-service";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";

type Banner = {
  kind: "error" | "success";
  message: string;
};

const AVAILABLE_ROLES: { key: Role; label: string; description: string }[] = [
  {
    key: "CUSTOMER_READ",
    label: "Customer Read",
    description: "View customers and related data",
  },
  {
    key: "CUSTOMER_WRITE",
    label: "Customer Write",
    description: "Create and update customer data",
  },
];

function friendlyError(err: unknown): string {
  const e = err as Partial<ApiError> | undefined;
  const status = typeof e?.status === "number" ? e.status : undefined;

  if (status === 409) return e?.message || "That username is already taken.";
  if (status === 400) return e?.message || "Please check your inputs and try again.";
  if (typeof e?.message === "string" && e.message.trim().length > 0) return e.message;
  return "Something went wrong. Please try again.";
}

const registerSchema = z
  .object({
    username: z.string().trim().min(1, "Username is required."),
    password: z.string().min(6, "Password must be at least 6 characters."),
    roles: z.array(z.enum(["CUSTOMER_READ", "CUSTOMER_WRITE"]))
      .min(1, "Select at least one role."),
  })
  .strict();

type RegisterValues = z.infer<typeof registerSchema>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export default function RegisterForm() {
  const router = useRouter();
  const [banner, setBanner] = useState<Banner | null>(null);

  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      username: "",
      password: "",
      roles: ["CUSTOMER_READ"],
    },
    mode: "onSubmit",
  });

  const roles = useWatch({ control: form.control, name: "roles" });
  const selectedRoleSet = useMemo(() => new Set(roles ?? []), [roles]);

  function toggleRole(role: Role) {
    const current = form.getValues("roles");
    const next = current.includes(role) ? current.filter((r) => r !== role) : [...current, role];
    form.setValue("roles", next, { shouldDirty: true, shouldTouch: true, shouldValidate: true });
  }

  async function onSubmit(values: RegisterValues) {
    setBanner(null);
    try {
      await register({
        username: values.username.trim(),
        password: values.password,
        roles: values.roles as Role[],
      });

      router.push("/login?registered=1");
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
            form.setError(key as keyof RegisterValues, { type: "server", message: msg });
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
            <CardTitle className="text-2xl font-semibold tracking-tight">Create account</CardTitle>
            <div className="text-sm text-zinc-600 dark:text-zinc-400">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-semibold text-zinc-900 underline-offset-4 hover:underline dark:text-zinc-50"
              >
                Sign in
              </Link>
              .
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            {banner && (
              <Alert variant={banner.kind === "success" ? "success" : "destructive"}>
                <AlertDescription>{banner.message}</AlertDescription>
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
                        <Input autoComplete="username" placeholder="Choose a username" {...field} />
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
                        <Input type="password" autoComplete="new-password" placeholder="Create a password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="roles"
                  render={() => (
                    <FormItem className="space-y-3">
                      <FormLabel>Roles</FormLabel>
                      <div className="space-y-2">
                        {AVAILABLE_ROLES.map((r) => (
                          <label
                            key={r.key}
                            className="flex items-start gap-3 rounded-2xl border border-zinc-200 bg-white p-3 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                          >
                            <Checkbox
                              checked={selectedRoleSet.has(r.key)}
                              onCheckedChange={() => toggleRole(r.key)}
                              className="mt-0.5"
                            />
                            <span className="grid gap-0.5">
                              <span className="font-medium text-zinc-900 dark:text-zinc-50">{r.label}</span>
                              <span className="text-xs text-zinc-600 dark:text-zinc-400">{r.description}</span>
                            </span>
                          </label>
                        ))}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button type="submit" className="w-full rounded-xl h-11" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? "Creating..." : "Create account"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
