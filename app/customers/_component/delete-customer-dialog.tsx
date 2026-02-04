"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import type { Customer } from "@/service/customer-service";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { deleteCustomerAction, type DeleteCustomerActionState } from "../../../lib/server-action/actions";

type Props = {
  customer: Customer;
  onDeleted?: (customerId: number) => void;
};

export default function DeleteCustomerDialog({ customer, onDeleted }: Props) {
  const [open, setOpen] = useState(false);
  const [state, formAction, isPending] = useActionState<DeleteCustomerActionState | null, FormData>(deleteCustomerAction, null);
  const lastHandledSuccessIdRef = useRef<number | null>(null);
  const isActive = customer.status === "ACTIVE";

  useEffect(() => {
    if (!open) return;
    if (!state?.ok) return;

    if (lastHandledSuccessIdRef.current === state.customerId) return;
    lastHandledSuccessIdRef.current = state.customerId;

    queueMicrotask(() => {
      onDeleted?.(state.customerId);
      setOpen(false);
    });
  }, [state, open, onDeleted]);

  function onConfirm() {
    if (isActive) {
      toast.error("Can't delete this customer because status is ACTIVE.");
      return;
    }
    const fd = new FormData();
    fd.set("customerId", String(customer.id));
    startTransition(() => {
      formAction(fd);
    });
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (next && isActive) {
          toast.error("Can't delete this customer because status is ACTIVE.");
          setOpen(false);
          return;
        }
        setOpen(next);
      }}
    >
      <AlertDialogTrigger asChild>
        <Button type="button" variant="destructive" size="xs">
          Delete
        </Button>
      </AlertDialogTrigger>

      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete customer</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to delete <span className="font-semibold">{customer.name}</span>? This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {state && !state.ok && <div className="text-sm text-rose-600 dark:text-rose-300">{state.message}</div>}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction asChild>
            <Button type="button" variant="destructive" disabled={isPending} onClick={onConfirm}>
              {isPending ? "Deleting..." : "Delete"}
            </Button>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
