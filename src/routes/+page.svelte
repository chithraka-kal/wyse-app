<script lang="ts">
  import { enhance } from '$app/forms';
  import { formatLkr } from '$lib/utils/money';

  let { data } = $props();

  let showAddModal = $state(false);
  let completingItem = $state<(typeof data.items)[number] | null>(null);
  let completePriceInput = $state('');
  let removingItem = $state<(typeof data.items)[number] | null>(null);
  let addSavingsItem = $state<(typeof data.items)[number] | null>(null);
  let addSavingsAmount = $state('25');

  const flashItems = $derived(
    data.items.filter((item) => item.zone === 'flash' && item.status === 'active')
  );
  const wishlistItems = $derived(
    data.items.filter((item) => item.zone === 'wishlist' && item.status === 'active')
  );
  const savingItems = $derived(
    data.items.filter((item) => item.zone === 'saving' && item.status === 'active')
  );
  const completedItems = $derived(
    data.items
      .filter((item) => item.status === 'done')
      .sort(
        (a, b) =>
          +new Date(b.completedAt || b.addedAt) - +new Date(a.completedAt || a.addedAt)
      )
  );
  const completedSpendMinor = $derived(
    completedItems.reduce((sum, item) => sum + item.priceMinor, 0)
  );

  function openCompleteModal(item: (typeof data.items)[number]) {
    completingItem = item;
    completePriceInput = item.priceMinor > 0 ? String(item.priceMinor / 100) : '';
  }
</script>

<main class="mx-auto max-w-6xl space-y-6 p-4 md:p-6">
  <header class="flex flex-wrap items-center justify-between gap-4">
    <div>
      <h1 class="text-2xl font-bold tracking-tight text-slate-900">Wyse</h1>
      <p class="text-sm text-slate-600">Spend with intention — SvelteKit + Turso</p>
    </div>
    <button
      type="button"
      onclick={() => (showAddModal = true)}
      class="rounded-xl bg-[#0F6E56] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0d5c48]"
    >
      + Add Item
    </button>
  </header>

  <section class="grid gap-4 md:grid-cols-3">
    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <h2 class="mb-3 text-lg font-semibold text-slate-900">⚡ Flash</h2>
      <div class="space-y-3">
        {#if flashItems.length === 0}
          <p class="text-sm text-slate-500">No flash items yet.</p>
        {/if}
        {#each flashItems as item (item.id)}
          <article class="space-y-2 rounded-xl border border-slate-200 p-3">
            <div class="flex items-start justify-between gap-2">
              <div>
                <h3 class="font-semibold text-slate-900">{item.name}</h3>
                <p class="text-xs text-slate-600">
                  {item.priceMinor > 0 ? formatLkr(item.priceMinor) : 'No price set'}
                </p>
              </div>
            </div>
            <div class="flex flex-wrap gap-2">
              <form method="POST" action="?/startSaving" use:enhance>
                <input type="hidden" name="id" value={item.id} />
                <button
                  type="submit"
                  class="rounded-lg bg-[#0F6E56] px-2.5 py-1 text-xs font-medium text-white"
                >
                  Start Saving
                </button>
              </form>
              <button
                type="button"
                onclick={() => (removingItem = item)}
                class="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700"
              >
                Remove
              </button>
              <button
                type="button"
                onclick={() => openCompleteModal(item)}
                title="Mark as completed"
                aria-label="Mark as completed"
                class="inline-flex items-center justify-center rounded-lg border border-emerald-300 bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100"
              >
                ✓
              </button>
            </div>
          </article>
        {/each}
      </div>
    </div>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <h2 class="mb-3 text-lg font-semibold text-slate-900">Wishlist</h2>
      <div class="space-y-3">
        {#if wishlistItems.length === 0}
          <p class="text-sm text-slate-500">No wishlist items yet.</p>
        {/if}
        {#each wishlistItems as item (item.id)}
          <article class="space-y-2 rounded-xl border border-slate-200 p-3">
            <div>
              <h3 class="font-semibold text-slate-900">{item.name}</h3>
              <p class="text-xs text-slate-600">
                {item.priceMinor > 0 ? formatLkr(item.priceMinor) : 'No price set'}
              </p>
            </div>
            <div class="flex flex-wrap gap-2">
              <form method="POST" action="?/startSaving" use:enhance>
                <input type="hidden" name="id" value={item.id} />
                <button
                  type="submit"
                  class="rounded-lg bg-[#0F6E56] px-2.5 py-1 text-xs font-medium text-white"
                >
                  Start Saving
                </button>
              </form>
              <button
                type="button"
                onclick={() => (removingItem = item)}
                class="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700"
              >
                Remove
              </button>
              <button
                type="button"
                onclick={() => openCompleteModal(item)}
                title="Mark as completed"
                aria-label="Mark as completed"
                class="inline-flex items-center justify-center rounded-lg border border-emerald-300 bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100"
              >
                ✓
              </button>
            </div>
          </article>
        {/each}
      </div>
    </div>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <h2 class="mb-3 text-lg font-semibold text-slate-900">Saving For</h2>
      <div class="space-y-3">
        {#if savingItems.length === 0}
          <p class="text-sm text-slate-500">No active savings goals.</p>
        {/if}
        {#each savingItems as item (item.id)}
          <article class="space-y-2 rounded-xl border border-slate-200 p-3">
            <div>
              <h3 class="font-semibold text-slate-900">{item.name}</h3>
              <p class="text-xs text-slate-600">
                {formatLkr(item.fundedMinor)} / {formatLkr(item.priceMinor)}
              </p>
            </div>
            <div class="flex flex-wrap gap-2">
              <button
                type="button"
                onclick={() => {
                  addSavingsItem = item;
                  addSavingsAmount = '25';
                }}
                class="rounded-lg bg-[#EF9F27] px-2.5 py-1 text-xs font-semibold text-slate-900"
              >
                Add Savings
              </button>
              <button
                type="button"
                onclick={() => (removingItem = item)}
                class="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700"
              >
                Remove
              </button>
              <button
                type="button"
                onclick={() => openCompleteModal(item)}
                title="Mark as completed"
                aria-label="Mark as completed"
                class="inline-flex items-center justify-center rounded-lg border border-emerald-300 bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100"
              >
                ✓
              </button>
            </div>
          </article>
        {/each}
      </div>
    </div>
  </section>

  <section class="rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h2 class="text-lg font-semibold text-slate-900">Completed</h2>
      <span class="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
        {completedItems.length} {completedItems.length === 1 ? 'item' : 'items'} • Total spent: {formatLkr(
          completedSpendMinor
        )}
      </span>
    </div>
    {#if completedItems.length === 0}
      <p class="text-sm text-slate-500">No completed items yet.</p>
    {:else}
      <div class="space-y-2">
        {#each completedItems as item (item.id)}
          <article class="flex items-center justify-between rounded-xl border border-emerald-100 bg-emerald-50/40 p-3">
            <div>
              <h3 class="text-sm font-semibold text-slate-900">{item.name}</h3>
              <p class="text-xs text-slate-600">
                {formatLkr(item.priceMinor)}
                {#if item.completedAt}
                  • Completed {new Date(item.completedAt).toLocaleDateString()}
                {/if}
              </p>
            </div>
            <span class="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">
              Completed
            </span>
          </article>
        {/each}
      </div>
    {/if}
  </section>
</main>

{#if showAddModal}
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
    <form
      method="POST"
      action="?/createItem"
      use:enhance={() => {
        return async ({ update }) => {
          await update();
          showAddModal = false;
        };
      }}
      class="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl"
    >
      <h2 class="text-lg font-semibold text-slate-900">Add Item</h2>
      <div>
        <label class="block text-sm font-medium text-slate-700" for="add-name">Name</label>
        <input
          id="add-name"
          name="name"
          required
          class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-700" for="add-price">Price (LKR)</label>
        <input
          id="add-price"
          name="price"
          type="number"
          min="0"
          step="0.01"
          value="0"
          class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-700" for="add-zone">Zone</label>
        <select
          id="add-zone"
          name="zone"
          class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="wishlist">Wishlist</option>
          <option value="flash">Flash</option>
          <option value="saving">Saving For</option>
        </select>
      </div>
      <div class="flex justify-end gap-2">
        <button
          type="button"
          onclick={() => (showAddModal = false)}
          class="rounded-lg border border-slate-300 px-4 py-2 text-sm"
        >
          Cancel
        </button>
        <button type="submit" class="rounded-lg bg-[#0F6E56] px-4 py-2 text-sm font-semibold text-white">
          Save
        </button>
      </div>
    </form>
  </div>
{/if}

{#if completingItem}
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
    <form
      method="POST"
      action="?/completeItem"
      use:enhance={() => {
        return async ({ update }) => {
          await update();
          completingItem = null;
        };
      }}
      class="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl"
    >
      <input type="hidden" name="id" value={completingItem.id} />
      <h2 class="text-lg font-semibold text-slate-900">Complete Item</h2>
      <p class="text-sm text-slate-600">
        Mark <span class="font-semibold text-slate-900">{completingItem.name}</span> as completed?
      </p>
      {#if completingItem.priceMinor > 0}
        <input type="hidden" name="price" value={completingItem.priceMinor / 100} />
      {:else}
        <div>
          <label class="block text-sm font-medium text-slate-700" for="complete-price">
            Price (LKR)
          </label>
          <input
            id="complete-price"
            name="price"
            type="number"
            min="0.01"
            step="0.01"
            required
            bind:value={completePriceInput}
            class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      {/if}
      <div class="flex justify-end gap-2">
        <button
          type="button"
          onclick={() => (completingItem = null)}
          class="rounded-lg border border-slate-300 px-4 py-2 text-sm"
        >
          Cancel
        </button>
        <button type="submit" class="rounded-lg bg-[#0F6E56] px-4 py-2 text-sm font-semibold text-white">
          Confirm Complete
        </button>
      </div>
    </form>
  </div>
{/if}

{#if addSavingsItem}
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
    <form
      method="POST"
      action="?/addSavings"
      use:enhance={() => {
        return async ({ update }) => {
          await update();
          addSavingsItem = null;
        };
      }}
      class="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl"
    >
      <input type="hidden" name="id" value={addSavingsItem.id} />
      <h2 class="text-lg font-semibold text-slate-900">Add Savings</h2>
      <p class="text-sm text-slate-600">Add funds to {addSavingsItem.name}</p>
      <input
        name="amount"
        type="number"
        min="0.01"
        step="0.01"
        required
        bind:value={addSavingsAmount}
        class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
      />
      <div class="flex justify-end gap-2">
        <button
          type="button"
          onclick={() => (addSavingsItem = null)}
          class="rounded-lg border border-slate-300 px-4 py-2 text-sm"
        >
          Cancel
        </button>
        <button type="submit" class="rounded-lg bg-[#0F6E56] px-4 py-2 text-sm font-semibold text-white">
          Add Savings
        </button>
      </div>
    </form>
  </div>
{/if}

{#if removingItem}
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
    <form
      method="POST"
      action="?/removeItem"
      use:enhance={() => {
        return async ({ update }) => {
          await update();
          removingItem = null;
        };
      }}
      class="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl"
    >
      <input type="hidden" name="id" value={removingItem.id} />
      <h2 class="text-lg font-semibold text-slate-900">Remove Item</h2>
      <p class="text-sm text-slate-600">
        Are you sure you want to remove <span class="font-semibold">{removingItem.name}</span>?
      </p>
      <div class="flex justify-end gap-2">
        <button
          type="button"
          onclick={() => (removingItem = null)}
          class="rounded-lg border border-slate-300 px-4 py-2 text-sm"
        >
          Cancel
        </button>
        <button type="submit" class="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white">
          Remove
        </button>
      </div>
    </form>
  </div>
{/if}
