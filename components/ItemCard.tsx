import FundProgress from "@/components/FundProgress";
import AiBadge from "@/components/AiBadge";
import { Item } from "@/types/wyse";

type ItemCardProps = {
  item: Item;
  isNextUp?: boolean;
  onStartSaving?: (item: Item) => void;
  onRemove?: (item: Item) => void;
  onAddFunds?: (item: Item) => void;
  onEdit?: (item: Item) => void;
  onComplete?: (item: Item) => void;
};

export default function ItemCard({ item, isNextUp, onStartSaving, onRemove, onAddFunds, onEdit, onComplete }: ItemCardProps) {
  const completeButton = onComplete ? (
    <button
      type="button"
      onClick={() => onComplete(item)}
      title="Mark as completed"
      aria-label="Mark as completed"
      className="inline-flex items-center justify-center rounded-lg border border-emerald-300 bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 20 20"
        fill="currentColor"
        className="h-4 w-4"
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z"
          clipRule="evenodd"
        />
      </svg>
    </button>
  ) : null;

  return (
    <article className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">{item.name}</h3>
          <p className="text-sm text-slate-600">
            {item.price && item.price > 0 ? `LKR ${item.price.toFixed(2)}` : "No price set"}
          </p>
          <div className="mt-1 flex items-center gap-2">
            {item.zone === "flash" ? (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                ⚡ Flash
              </span>
            ) : null}
            {item.tier ? (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                {item.tier === 'big' ? 'Big' : item.tier === 'medium' ? 'Medium' : 'Small'}
              </span>
            ) : null}
            {isNextUp ? <span className="text-sm">⭐ Next up</span> : null}
          </div>
        </div>
        {item.aiSuggested ? <AiBadge /> : null}
      </div>
      {item.zone === 'flash' ? (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onStartSaving?.(item)}
            className="rounded-lg bg-[#0F6E56] px-3 py-1.5 text-sm font-medium text-white"
          >
            Start Saving
          </button>
          <button
            type="button"
            onClick={() => onEdit?.(item)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => onRemove?.(item)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Remove
          </button>
          {completeButton}
        </div>
      ) : item.zone === 'wishlist' ? (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onStartSaving?.(item)}
            className="rounded-lg bg-[#0F6E56] px-3 py-1.5 text-sm font-medium text-white"
          >
            Start Saving
          </button>
          <button
            type="button"
            onClick={() => onEdit?.(item)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => onRemove?.(item)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700"
          >
            Remove
          </button>
          {completeButton}
        </div>
      ) : (
        <>
          <FundProgress funded={item.funded} price={item.price} />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onAddFunds?.(item)}
              className="rounded-lg bg-[#EF9F27] px-3 py-1.5 text-sm font-semibold text-slate-900"
            >
              Add Savings
            </button>
            <button
              type="button"
              onClick={() => onEdit?.(item)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700"
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => onRemove?.(item)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700"
            >
              Remove
            </button>
            {completeButton}
            {item.priority === 1 ? (
              <span className="inline-flex items-center gap-1.5 text-sm text-amber-600">
                <span className="h-2 w-2 rounded-full bg-amber-400" /> Urgent
              </span>
            ) : item.priority === 3 ? (
              <span className="inline-flex items-center gap-1.5 text-sm text-slate-500">
                <span className="h-2 w-2 rounded-full bg-gray-400" /> Low priority
              </span>
            ) : null}
          </div>
        </>
      )}
    </article>
  );
}
