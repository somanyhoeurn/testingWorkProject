"use client";

import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Sort = "ASC" | "DESC";

type Props = {
  search: string;
  type: string;
  status: string;
  customerSort: Sort;
  onSearchChange: (value: string) => void;
  onTypeChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onCustomerSortChange: (value: Sort) => void;
  onClear: () => void;
  canClear: boolean;
};

export default function CustomersFilters({
  search,
  type,
  status,
  customerSort,
  onSearchChange,
  onTypeChange,
  onStatusChange,
  onCustomerSortChange,
  onClear,
  canClear,
}: Props) {
  return (
    <div className="mt-6 rounded-2xl bg-zinc-50 p-4 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
      <div className="grid gap-3 lg:flex lg:items-end">
        <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="grid gap-1">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">Search</label>
            <Input
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="search"
              className="h-10 rounded-xl"
            />
          </div>

          <div className="grid gap-1">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">Type</label>
            <Select value={type} onValueChange={onTypeChange}>
              <SelectTrigger className="w-full rounded-xl h-10">
                <SelectValue placeholder="--" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="CORPORATE">CORPORATE</SelectItem>
                <SelectItem value="INDIVIDUAL">INDIVIDUAL</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-1">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">Status</label>
            <Select value={status} onValueChange={onStatusChange}>
              <SelectTrigger className="w-full rounded-xl h-10">
                <SelectValue placeholder="--" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                <SelectItem value="INACTIVE">INACTIVE</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-1">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">Sort</label>
            <Select value={customerSort} onValueChange={(v) => onCustomerSortChange(v as Sort)}>
              <SelectTrigger className="w-full rounded-xl h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ASC">ASC</SelectItem>
                <SelectItem value="DESC">DESC</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex justify-end lg:pl-3">
          <Button type="button" variant="outline" onClick={onClear} disabled={!canClear} className="h-10 rounded-xl">
            <XIcon className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
