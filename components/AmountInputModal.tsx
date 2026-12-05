"use client";

import { FormEvent, useState } from "react";

type AmountInputModalProps = {
  title: string;
  description?: string;
  defaultValue?: string;
  confirmLabel?: string;
  onClose: () => void;
  onSubmit: (amount: number) => Promise<void> | void;
};

export default function AmountInputModal({
  title,
  description,
  defaultValue = "",
  confirmLabel = "Continue",
  onClose,
  onSubmit,
}: AmountInputModalProps) {
  const [value, setValue] = useState(defaultValue);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const amount = Number(value);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Please enter a valid amount greater than 0.");
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onSubmit(amount);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
      >
        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
        {description ? <p className="mt-1 text-sm text-slate-600">{description}</p> : null}

        <div className="mt-4">
          <label
            htmlFor="amount-input-modal"
            className="block text-sm font-medium text-slate-700"
          >
            Amount (LKR)
          </label>
          <input
            id="amount-input-modal"
            type="number"
            min="0.01"
            step="0.01"
            autoFocus
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              if (error) setError(null);
            }}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F6E56] focus:outline-none"
          />
          {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[#0F6E56] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0d5c48] disabled:opacity-50"
          >
            {submitting ? "Saving..." : confirmLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
