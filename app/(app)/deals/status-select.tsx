"use client";

import { setDealStatus } from "./actions";

const OPTIONS: { value: string; label: string }[] = [
  { value: "pitched", label: "Pitched" },
  { value: "negotiating", label: "Negotiating" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
  { value: "lost", label: "Lost" },
];

export function StatusSelect({ id, status }: { id: string; status: string }) {
  return (
    <form action={setDealStatus} className="flex-1">
      <input type="hidden" name="id" value={id} />
      <select
        name="status"
        defaultValue={status}
        className="input text-xs"
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
      >
        {OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </form>
  );
}
