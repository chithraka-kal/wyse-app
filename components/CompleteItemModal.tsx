"use client";

import { useState } from "react";
import { Item } from "@/types/wyse";

type CompleteItemModalProps = {
  item: Item;
  onClose: () => void;
  onConfirm: (item: Item, price: number) => Promise<void> | void;
};

export default function CompleteItemModal({
  item,
  onClose,
  onConfirm,
}: CompleteItemModalProps) {
  const hasPrice = Boolean(item.price && item.price > 0);
  const [priceInput, setPriceInput] = useState(hasPrice ? String(item.price) : "");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleConfirm() {
    const finalPrice = hasPrice ? item.price : Number(priceInput);
    if (!Number.isFinite(finalPrice) || finalPrice <= 0) {
      setError("Please enter a valid price greater than 0.");
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onConfirm(item, finalPrice);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-slate-900">Complete Item</h2>
        <p className="mt-2 text-sm text-slate-600">
          Mark <span className="font-semibold text-slate-900">{item.name}</span>{" "}
          {item.price > 0 ? `(LKR ${item.price.toFixed(2)})` : ""} as completed?
        </p>
        <p className="mt-1 text-xs text-slate-500">
          This records the item as bought directly without moving it through Saving For.
        </p>

        {!hasPrice ? (
          <div className="mt-4">
            <label
              htmlFor="complete-item-price"
              className="block text-sm font-medium text-slate-700"
            >
              Price (LKR)
            </label>
            <input
              id="complete-item-price"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="Enter price"
              value={priceInput}
              onChange={(e) => {
                setPriceInput(e.target.value);
                if (error) setError(null);
              }}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F6E56] focus:outline-none"
            />
            {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
          </div>
        ) : null}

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
            type="button"
            onClick={handleConfirm}
            disabled={submitting}
            className="rounded-lg bg-[#0F6E56] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0d5c48] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "Completing..." : "Confirm Complete"}
          </button>
        </div>
      </div>
    </div>
  );
}
