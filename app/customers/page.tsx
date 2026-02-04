"use client";

import { useState } from "react";
import CustomersHeader from "./_component/customers-header";
import CustomersTable from "./_component/customers-table";

export default function CustomersPage() {
  const [reloadKey, setReloadKey] = useState(0);

  return (
    <div className="min-h-screen bg-zinc-50 px-10 py-10 text-zinc-900 dark:bg-black dark:text-zinc-50">
      <div className="w-full rounded-3xl bg-white p-8 shadow-sm ring-1 ring-zinc-200 dark:bg-zinc-950 dark:ring-zinc-800">
        <CustomersHeader />
        <hr className="mt-5 border-zinc-200 dark:border-zinc-800" />
        <div className="mt-6">
          <CustomersTable
            key={reloadKey}
            onCustomerCreated={() => {
              setReloadKey((k) => k + 1);
            }}
          />
        </div>
      </div>
    </div>
  );
}
