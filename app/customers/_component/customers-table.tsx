"use client";

import { useEffect, useMemo, useState } from "react";
import { getCustomers, type Customer } from "@/service/customer-service";
import CustomersFilters from "./customers-filters";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import CreateCustomerDialog from "./create-customer-dialog";
import EditCustomerDialog from "./edit-customer-dialog";
import DeleteCustomerDialog from "./delete-customer-dialog";
import { getRoles } from "@/lib/auth";

type State =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "success"; items: Customer[]; page: number; size: number; totalPages: number; totalItems: number };

type Props = {
  onCustomerCreated?: () => void;
};

export default function CustomersTable({ onCustomerCreated }: Props) {
  const canWrite = useMemo(() => {
    const roles = getRoles();
    return roles.includes("CUSTOMER_WRITE");
  }, []);

  const [page, setPage] = useState(0);
  const [size] = useState(20);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [customerSort, setCustomerSort] = useState<"ASC" | "DESC">("ASC");
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    let cancelled = false;

    getCustomers({ page, size, search, type, status, customerSort })
      .then((res) => {
        if (cancelled) return;
        setState({
          kind: "success",
          items: res.data.items,
          page: res.data.page,
          size: res.data.size,
          totalPages: res.data.totalPages,
          totalItems: res.data.totalItems,
        });
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        const msg = e instanceof Error ? e.message : "Failed to load customers";
        setState({ kind: "error", message: msg });
      });

    return () => {
      cancelled = true;
    };
  }, [page, size, search, type, status, customerSort]);

  const canPrev = useMemo(() => page > 0, [page]);
  const canNext = useMemo(
    () => state.kind === "success" && page < state.totalPages - 1,
    [state, page]
  );

  const canClearFilters = useMemo(() => {
    return search.trim().length > 0 || type.trim().length > 0 || status.trim().length > 0 || customerSort !== "ASC";
  }, [search, type, status, customerSort]);

  return (
    <div className="w-full text-zinc-900 dark:text-zinc-50">
      <div className="w-full">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between items-center">
          <div>
            <h1 className="text-2xl font-semibold text-[#004a75] tracking-tight">Customers Management</h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Page {page + 1}
              {state.kind === "success" ? ` of ${state.totalPages} • ${state.totalItems} total` : ""}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {canWrite && (
              <CreateCustomerDialog
                onCreated={() => {
                  onCustomerCreated?.();
                }}
              />
            )}
          </div>
        </div>

        <CustomersFilters
          search={search}
          type={type}
          status={status}
          customerSort={customerSort}
          canClear={canClearFilters}
          onClear={() => {
            if (!canClearFilters) return;
            setState({ kind: "loading" });
            setPage(0);
            setSearch("");
            setType("");
            setStatus("");
            setCustomerSort("ASC");
          }}
          onSearchChange={(value) => {
            setState({ kind: "loading" });
            setPage(0);
            setSearch(value);
          }}
          onTypeChange={(value) => {
            setState({ kind: "loading" });
            setPage(0);
            setType(value);
          }}
          onStatusChange={(value) => {
            setState({ kind: "loading" });
            setPage(0);
            setStatus(value);
          }}
          onCustomerSortChange={(value) => {
            setState({ kind: "loading" });
            setPage(0);
            setCustomerSort(value);
          }}
        />

        <div className="mt-6 overflow-x-auto rounded-2xl ring-1 ring-zinc-200 dark:ring-zinc-800">
          {state.kind === "loading" && (
            <div className="p-6 text-sm text-zinc-600 dark:text-zinc-400">Loading...</div>
          )}

          {state.kind === "error" && (
            <div className="p-6 text-sm text-rose-600 dark:text-rose-300">{state.message}</div>
          )}

          {state.kind === "success" && (
            <Table className="min-w-full text-left text-sm">
              <TableHeader className="bg-zinc-50 text-xs font-semibold text-zinc-700 dark:bg-zinc-900 dark:text-zinc-200">
                <TableRow>
                  <TableHead className="px-4 py-3">ID</TableHead>
                  <TableHead className="px-4 py-3">Name</TableHead>
                  <TableHead className="px-4 py-3">Email</TableHead>
                  <TableHead className="px-4 py-3">Phone</TableHead>
                  <TableHead className="px-4 py-3">Type</TableHead>
                  <TableHead className="px-4 py-3">Status</TableHead>
                  <TableHead className="px-4 py-3">Created</TableHead>
                  {canWrite && <TableHead className="px-4 py-3 text-right">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {state.items.map((c) => (
                  <TableRow key={c.id} className="bg-white dark:bg-zinc-950">
                    <TableCell className="px-4 py-3 font-mono text-xs text-zinc-600 dark:text-zinc-400">{c.id}</TableCell>
                    <TableCell className="px-4 py-3 font-medium">{c.name}</TableCell>
                    <TableCell className="px-4 py-3 text-zinc-700 dark:text-zinc-300">{c.email}</TableCell>
                    <TableCell className="px-4 py-3 text-zinc-700 dark:text-zinc-300">{c.phone}</TableCell>
                    <TableCell className="px-4 py-3">{c.type}</TableCell>
                    <TableCell className="px-4 py-3">{c.status}</TableCell>
                    <TableCell className="px-4 py-3 text-zinc-700 dark:text-zinc-300">{new Date(c.createdAt).toLocaleString()}</TableCell>
                    {canWrite && (
                      <TableCell className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <EditCustomerDialog
                            customer={c}
                            onUpdated={() => {
                              setState({ kind: "loading" });
                              onCustomerCreated?.();
                            }}
                          />
                          <DeleteCustomerDialog
                            customer={c}
                            onDeleted={() => {
                              setState({ kind: "loading" });
                              onCustomerCreated?.();
                            }}
                          />
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))}

                {state.items.length === 0 && (
                  <TableRow>
                    <TableCell
                      className="px-4 py-8 text-center text-zinc-600 dark:text-zinc-400"
                      colSpan={canWrite ? 8 : 7}
                    >
                      No customers.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setState({ kind: "loading" });
              setPage((p) => Math.max(0, p - 1));
            }}
            disabled={!canPrev || state.kind === "loading"}
            className="rounded-xl"
          >
            Prev
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setState({ kind: "loading" });
              setPage((p) => p + 1);
            }}
            disabled={!canNext || state.kind === "loading"}
            className="rounded-xl"
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
