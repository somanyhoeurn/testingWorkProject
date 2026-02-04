"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import type { CreateCustomerRequest, Customer } from "@/service/customer-service";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createCustomerAction, type CreateCustomerActionState } from "../../../lib/server-action/actions";

type Props = {
  onCreated?: (customer: Customer) => void;
};

const createCustomerSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(50, "Name must be less than 50 characters."),
  type: z.enum(["INDIVIDUAL", "CORPORATE"]),
  email: z.string().trim().min(1, "Email is required.").email("Invalid email."),
  phone: z
    .string()
    .trim()
    .min(1, "Phone is required.")
    .regex(/^\+?[0-9]{6,20}$/, "Phone must be a valid number."),
});

type CreateCustomerValues = z.infer<typeof createCustomerSchema>;

function hasFieldErrors(state: CreateCustomerActionState | null): boolean {
  if (!state || state.ok) return false;
  const bag = state.fieldErrors;
  if (!bag) return false;
  return Object.values(bag).some((v) => typeof v === "string" && v.trim().length > 0);
}

export default function CreateCustomerDialog({ onCreated }: Props) {
  const [open, setOpen] = useState(false);
  const [state, formAction, isPending] = useActionState<CreateCustomerActionState | null, FormData>(
    createCustomerAction,
    null
  );
  const lastHandledSuccessIdRef = useRef<number | null>(null);

  const form = useForm<CreateCustomerValues>({
    resolver: zodResolver(createCustomerSchema),
    defaultValues: {
      name: "",
      type: "INDIVIDUAL",
      email: "",
      phone: "",
    },
    mode: "onChange",
  });

  useEffect(() => {
    if (!open) return;
    if (!state?.ok) return;

    if (lastHandledSuccessIdRef.current === state.customer.id) return;
    lastHandledSuccessIdRef.current = state.customer.id;

    queueMicrotask(() => {
      onCreated?.(state.customer);
      setOpen(false);
      form.reset({ name: "", type: "INDIVIDUAL", email: "", phone: "" });
    });
  }, [state, open, onCreated, form]);

  useEffect(() => {
    if (!open) return;
    if (!state || state.ok) return;
    if (!state.fieldErrors) return;

    queueMicrotask(() => {
      for (const [key, msg] of Object.entries(state.fieldErrors ?? {})) {
        if (typeof msg === "string" && msg.trim().length > 0) {
          form.setError(key as keyof CreateCustomerValues, { type: "server", message: msg });
        }
      }
    });
  }, [state, open, form]);

  async function onSubmit(values: CreateCustomerValues) {
    const payload: CreateCustomerRequest = {
      name: values.name.trim(),
      type: values.type,
      email: values.email.trim(),
      phone: values.phone.trim(),
    };

    const fd = new FormData();
    fd.set("name", payload.name);
    fd.set("type", payload.type);
    fd.set("email", payload.email);
    fd.set("phone", payload.phone);

    startTransition(() => {
      formAction(fd);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">Create customer</Button>
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create customer</DialogTitle>
          <DialogDescription>Fill in customer details then submit.</DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Type</FormLabel>
                  <FormControl>
                    <Select
                      value={field.value}
                      onValueChange={(v) => field.onChange(v as CreateCustomerRequest["type"])}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="INDIVIDUAL">INDIVIDUAL</SelectItem>
                        <SelectItem value="CORPORATE">CORPORATE</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="Email" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone</FormLabel>
                  <FormControl>
                    <Input placeholder="Phone" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {state && !state.ok && !hasFieldErrors(state) && (
              <div className="text-sm text-rose-600 dark:text-rose-300">{state.message}</div>
            )}

            <DialogFooter>
              <Button type="submit" disabled={!form.formState.isValid || isPending}>
                {isPending ? "Creating..." : "Create"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
