"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import type { Customer, UpdateCustomerRequest } from "@/service/customer-service";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { updateCustomerAction, type UpdateCustomerActionState } from "../../../lib/server-action/actions";

type Props = {
  customer: Customer;
  onUpdated?: (customer: Customer) => void;
};

const updateCustomerSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(50, "Name must be less than 50 characters."),
  type: z.enum(["INDIVIDUAL", "CORPORATE"]),
  email: z.string().trim().min(1, "Email is required.").email("Invalid email."),
  phone: z
    .string()
    .trim()
    .min(1, "Phone is required.")
    .regex(/^\+?[0-9]{6,20}$/, "Phone must be a valid number."),
  status: z.enum(["ACTIVE", "INACTIVE"]),
});

type UpdateCustomerValues = z.infer<typeof updateCustomerSchema>;

function hasFieldErrors(state: UpdateCustomerActionState | null): boolean {
  if (!state || state.ok) return false;
  const bag = state.fieldErrors;
  if (!bag) return false;
  return Object.values(bag).some((v) => typeof v === "string" && v.trim().length > 0);
}

export default function EditCustomerDialog({ customer, onUpdated }: Props) {
  const [open, setOpen] = useState(false);
  const [state, formAction, isPending] = useActionState<UpdateCustomerActionState | null, FormData>(updateCustomerAction, null);
  const lastHandledSuccessIdRef = useRef<number | null>(null);

  const form = useForm<UpdateCustomerValues>({
    resolver: zodResolver(updateCustomerSchema),
    defaultValues: {
      name: customer.name ?? "",
      type: (customer.type === "CORPORATE" ? "CORPORATE" : "INDIVIDUAL") as UpdateCustomerRequest["type"],
      email: customer.email ?? "",
      phone: customer.phone ?? "",
      status: (customer.status === "INACTIVE" ? "INACTIVE" : "ACTIVE") as UpdateCustomerRequest["status"],
    },
    mode: "onChange",
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      name: customer.name ?? "",
      type: (customer.type === "CORPORATE" ? "CORPORATE" : "INDIVIDUAL") as UpdateCustomerRequest["type"],
      email: customer.email ?? "",
      phone: customer.phone ?? "",
      status: (customer.status === "INACTIVE" ? "INACTIVE" : "ACTIVE") as UpdateCustomerRequest["status"],
    });
  }, [open, customer, form]);

  useEffect(() => {
    if (!open) return;
    if (!state?.ok) return;

    if (lastHandledSuccessIdRef.current === state.customer.id) return;
    lastHandledSuccessIdRef.current = state.customer.id;

    queueMicrotask(() => {
      onUpdated?.(state.customer);
      setOpen(false);
    });
  }, [state, open, onUpdated]);

  useEffect(() => {
    if (!open) return;
    if (!state || state.ok) return;
    if (!state.fieldErrors) return;

    queueMicrotask(() => {
      for (const [key, msg] of Object.entries(state.fieldErrors ?? {})) {
        if (typeof msg === "string" && msg.trim().length > 0) {
          form.setError(key as keyof UpdateCustomerValues, { type: "server", message: msg });
        }
      }
    });
  }, [state, open, form]);

  async function onSubmit(values: UpdateCustomerValues) {
    const payload: UpdateCustomerRequest = {
      name: values.name.trim(),
      type: values.type,
      email: values.email.trim(),
      phone: values.phone.trim(),
      status: values.status,
    };

    const fd = new FormData();
    fd.set("customerId", String(customer.id));
    fd.set("name", payload.name);
    fd.set("type", payload.type);
    fd.set("email", payload.email);
    fd.set("phone", payload.phone);
    fd.set("status", payload.status);

    startTransition(() => {
      formAction(fd);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="xs">
          Edit
        </Button>
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit customer</DialogTitle>
          <DialogDescription>Update customer details then submit.</DialogDescription>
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
                    <Select value={field.value} onValueChange={(v) => field.onChange(v as UpdateCustomerRequest["type"])}>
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

            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Status</FormLabel>
                  <FormControl>
                    <Select value={field.value} onValueChange={(v) => field.onChange(v as UpdateCustomerRequest["status"])}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                        <SelectItem value="INACTIVE">INACTIVE</SelectItem>
                      </SelectContent>
                    </Select>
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
                {isPending ? "Saving..." : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
