<script lang="ts">
  import { enhance } from '$app/forms';
  import { formatLkr } from '$lib/utils/money';
  import { getBuyNextItem } from '$lib/utils/buyNext';

  let { data, form } = $props();
  type Item = (typeof data.items)[number];

  let showAdd = $state(false);
  let showLogFunds = $state(false);
  let editing = $state<Item | null>(null);
  let completing = $state<Item | null>(null);
  let completePrice = $state('');
  let removing = $state<Item | null>(null);
  let savingTo = $state<Item | null>(null);
  let savingAmount = $state('25');
  let starting = $state<Item | null>(null);
  let question = $state('');
  let questionLoading = $state(false);

  // add-item form state (+ AI categorise)
  let addZone = $state('wishlist');
  let addName = $state('');
  let addPrice = $state('');
  let addPriority = $state(2);
  let aiText = $state('');
  let aiBusy = $state(false);
  let aiMsg = $state('');
  let aiSuggested = $state(false);

  // log-funds form state (+ AI allocate)
  let fundAmount = $state('');
  let fundSource = $state('manual');
  let alloc = $state<Record<number, string>>({});
  let fundAi = $state(false);
  let fundAiBusy = $state(false);
  let fundAiMsg = $state('');

  const active = $derived(data.items.filter((i) => i.status === 'active'));
  const flash = $derived(active.filter((i) => i.zone === 'flash'));
  const wishlist = $derived(active.filter((i) => i.zone === 'wishlist'));
  const saving = $derived(
    active
      .filter((i) => i.zone === 'saving')
      .sort((a, b) => b.fundedMinor / (b.priceMinor || 1) - a.fundedMinor / (a.priceMinor || 1))
  );
  const completed = $derived(
    data.items
      .filter((i) => i.status === 'done')
      .sort((a, b) => +new Date(b.completedAt || b.addedAt) - +new Date(a.completedAt || a.addedAt))
  );
  const completedSpend = $derived(completed.reduce((s, i) => s + i.priceMinor, 0));
  const totals = $derived({
    needed: saving.reduce((s, i) => s + i.priceMinor, 0),
    funded: saving.reduce((s, i) => s + i.fundedMinor, 0),
  });
  const nextUp = $derived(getBuyNextItem(saving));
  const tiers = $derived([
    { key: 'big', label: 'Big', items: saving.filter((i) => i.tier === 'big') },
    { key: 'medium', label: 'Medium', items: saving.filter((i) => i.tier === 'medium') },
    { key: 'small', label: 'Small', items: saving.filter((i) => i.tier === 'small') },
  ]);
  const allocTotal = $derived(
    Object.values(alloc).reduce((s, v) => s + (Number(v) || 0), 0)
  );
  const allocJson = $derived(
    JSON.stringify(
      Object.entries(alloc)
        .filter(([, v]) => Number(v) > 0)
        .map(([id, v]) => ({ itemId: Number(id), amount: Number(v) }))
    )
  );

  function openComplete(item: Item) {
    completing = item;
    completePrice = item.priceMinor > 0 ? String(item.priceMinor / 100) : '';
  }

  async function startSavingFlow(item: Item) {
    starting = item;
    question = '';
    questionLoading = true;
    const big = tiers[0].items[0];
    try {
      const res = await fetch('/api/ai/interrogate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemId: item.id,
          name: item.name,
          price: item.priceMinor / 100,
          highTierGoal: big?.name ?? 'none',
          highTierProgress: big ? Math.round((big.fundedMinor / (big.priceMinor || 1)) * 100) : 0,
        }),
      });
      question = (await res.json()).result ?? '';
    } catch {
      question = '';
    } finally {
      questionLoading = false;
    }
  }

  async function aiCategorise() {
    if (!aiText.trim()) return;
    aiBusy = true;
    aiMsg = '';
    try {
      const res = await fetch('/api/ai/categorise', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawInput: aiText }),
      });
      const body = await res.json();
      if (body.result) {
        addName = body.result.name ?? addName;
        addPrice = String(body.result.price ?? addPrice);
        addPriority = [1, 2, 3].includes(body.result.priority) ? body.result.priority : 2;
        addZone = ['wishlist', 'saving'].includes(body.result.zone) ? body.result.zone : 'wishlist';
        aiSuggested = true;
      } else {
        aiMsg = body.message ?? 'AI unavailable. Fill manually.';
      }
    } catch {
      aiMsg = 'AI unavailable. Fill manually.';
    } finally {
      aiBusy = false;
    }
  }

  async function aiAllocate() {
    const amount = Number(fundAmount);
    if (!(amount > 0)) {
      fundAiMsg = 'Enter an amount first.';
      return;
    }
    fundAiBusy = true;
    fundAiMsg = '';
    try {
      const res = await fetch('/api/ai/allocate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount,
          items: saving.map((i) => ({
            itemId: i.id,
            name: i.name,
            price: i.priceMinor / 100,
            funded: i.fundedMinor / 100,
            priority: i.priority,
          })),
        }),
      });
      const body = await res.json();
      if (body.aiAvailable && body.result.length) {
        alloc = Object.fromEntries(body.result.map((r: { itemId: number; amount: number }) => [r.itemId, String(r.amount)]));
        fundAi = true;
      } else {
        fundAiMsg = body.message ?? 'AI unavailable. Fill manually.';
      }
    } catch {
      fundAiMsg = 'AI unavailable. Fill manually.';
    } finally {
      fundAiBusy = false;
    }
  }

  function resetAdd() {
    addZone = 'wishlist'; addName = ''; addPrice = ''; addPriority = 2; aiText = ''; aiMsg = ''; aiSuggested = false;
  }
  function resetFunds() {
    fundAmount = ''; fundSource = 'manual'; alloc = {}; fundAi = false; fundAiMsg = '';
  }

  const inputCls = 'mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm';
  const cancelCls = 'rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50';
  const primaryCls = 'rounded-lg bg-[#0F6E56] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0d5c48] disabled:opacity-50';
</script>

{#snippet actions(item: Item, mode: 'flash' | 'wishlist' | 'saving')}
  <div class="flex flex-wrap items-center gap-2">
    {#if mode === 'saving'}
      <button type="button" onclick={() => { savingTo = item; savingAmount = '25'; }} class="rounded-lg bg-[#EF9F27] px-2.5 py-1 text-xs font-semibold text-slate-900">Add Savings</button>
    {:else}
      <button type="button" onclick={() => startSavingFlow(item)} class="rounded-lg bg-[#0F6E56] px-2.5 py-1 text-xs font-medium text-white">Start Saving</button>
    {/if}
    <button type="button" onclick={() => (editing = item)} class="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700">Edit</button>
    <button type="button" onclick={() => (removing = item)} class="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700">Remove</button>
    <button type="button" onclick={() => openComplete(item)} title="Mark as completed" aria-label="Mark as completed" class="inline-flex items-center justify-center rounded-lg border border-emerald-300 bg-emerald-50 px-2 py-1 text-xs text-emerald-700 hover:bg-emerald-100">✓</button>
  </div>
{/snippet}

{#snippet card(item: Item, mode: 'flash' | 'wishlist' | 'saving')}
  <article class="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
    <div class="flex items-start justify-between gap-2">
      <div>
        <h3 class="text-sm font-semibold text-slate-900">{item.name}</h3>
        <p class="text-xs text-slate-600">{item.priceMinor > 0 ? formatLkr(item.priceMinor) : 'No price set'}</p>
        <div class="mt-1 flex flex-wrap items-center gap-1.5">
          {#if mode === 'flash'}<span class="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">⚡ Flash</span>{/if}
          {#if item.tier}<span class="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium capitalize text-slate-700">{item.tier}</span>{/if}
          {#if item.priority === 1}<span class="inline-flex items-center gap-1 text-xs text-amber-600"><span class="h-2 w-2 rounded-full bg-amber-400"></span>Urgent</span>
          {:else if item.priority === 3}<span class="inline-flex items-center gap-1 text-xs text-slate-500"><span class="h-2 w-2 rounded-full bg-gray-400"></span>Low priority</span>{/if}
          {#if nextUp?.id === item.id}<span class="text-xs">⭐ Next up</span>{/if}
          {#if item.aiSuggested}<span class="rounded-full bg-violet-100 px-2 py-0.5 text-xs text-violet-700">AI suggested</span>{/if}
        </div>
      </div>
    </div>
    {#if mode === 'saving'}
      {@const pct = item.priceMinor > 0 ? Math.min(100, Math.round((item.fundedMinor / item.priceMinor) * 100)) : 0}
      <div>
        <div class="h-2 overflow-hidden rounded-full bg-slate-100"><div class="h-full bg-[#0F6E56]" style="width:{pct}%"></div></div>
        <p class="mt-1 text-xs text-slate-600">{formatLkr(item.fundedMinor)} / {formatLkr(item.priceMinor)} ({pct}%)</p>
      </div>
    {/if}
    {@render actions(item, mode)}
  </article>
{/snippet}


<main class="mx-auto max-w-6xl space-y-6 p-4 md:p-6">
  <header class="flex flex-wrap items-start justify-between gap-4">
    <div>
      <p class="text-sm font-semibold text-[#0F6E56]">Wyse</p>
      <h1 class="text-2xl font-bold tracking-tight text-slate-900">Spend with intention</h1>
      <p class="text-sm text-slate-600">Signed in as {data.user?.displayName}</p>
      <p class="text-sm text-slate-600">Total funded {formatLkr(totals.funded)} / needed {formatLkr(totals.needed)}</p>
      <p class="text-sm text-slate-600">Available savings: {formatLkr(data.availableMinor)}</p>
    </div>
    <div class="flex flex-wrap items-center gap-2">
      <a href="/boards" class="rounded-xl border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700">Boards</a>
      <a href="/funds" class="rounded-xl border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700">Funds</a>
      <button type="button" onclick={() => { resetAdd(); showAdd = true; }} class="rounded-xl bg-[#0F6E56] px-4 py-2 text-sm font-semibold text-white">+ Add item</button>
      <button type="button" onclick={() => { resetFunds(); showLogFunds = true; }} class="rounded-xl bg-[#EF9F27] px-4 py-2 text-sm font-semibold text-slate-900">Add savings</button>
      <form method="POST" action="/logout"><button class="rounded-xl border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700">Logout</button></form>
    </div>
  </header>

  {#if form?.error}
    <p class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{form.error}</p>
  {/if}

  {#if nextUp}
    <section class="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-slate-800">
      Buy Next: <span class="font-semibold">{nextUp.name}</span> ({formatLkr(nextUp.priceMinor)})
    </section>
  {/if}

  <section class="grid gap-4 md:grid-cols-2">
    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div class="mb-3 flex items-center justify-between">
        <h2 class="text-lg font-semibold text-slate-900">⚡ Flash Items</h2>
        <span class="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">Quick List</span>
      </div>
      <div class="max-h-[60vh] space-y-3 overflow-y-auto pr-1">
        {#each flash as item (item.id)}{@render card(item, 'flash')}{:else}<p class="text-sm text-slate-500">No flash items yet.</p>{/each}
      </div>
    </div>
    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <h2 class="mb-3 text-lg font-semibold text-slate-900">Wishlist</h2>
      <div class="max-h-[60vh] space-y-3 overflow-y-auto pr-1">
        {#each wishlist as item (item.id)}{@render card(item, 'wishlist')}{:else}<p class="text-sm text-slate-500">No wishlist items yet.</p>{/each}
      </div>
    </div>
  </section>

  <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
    <h2 class="mb-3 text-lg font-semibold text-slate-900">Saving For</h2>
    <div class="grid gap-3 md:grid-cols-3">
      {#each tiers as tier (tier.key)}
        <div class="space-y-2 rounded-xl bg-slate-50 p-2">
          <h3 class="px-1 text-sm font-semibold uppercase tracking-wide text-slate-700">{tier.label}</h3>
          {#each tier.items as item (item.id)}{@render card(item, 'saving')}{:else}<p class="px-1 text-xs text-slate-500">No items</p>{/each}
        </div>
      {/each}
    </div>
  </section>

  <section class="rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h2 class="text-lg font-semibold text-slate-900">Completed</h2>
      <span class="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
        {completed.length} {completed.length === 1 ? 'item' : 'items'} • Total spent: {formatLkr(completedSpend)}
      </span>
    </div>
    <div class="max-h-[45vh] space-y-2 overflow-y-auto pr-1">
      {#each completed as item (item.id)}
        <article class="flex items-center justify-between rounded-xl border border-emerald-100 bg-emerald-50/40 p-3">
          <div>
            <h3 class="text-sm font-semibold text-slate-900">{item.name}</h3>
            <p class="text-xs text-slate-600">
              {formatLkr(item.priceMinor)}{#if item.completedAt} • Completed {new Date(item.completedAt).toLocaleDateString()}{/if}
            </p>
          </div>
          <span class="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">Completed</span>
        </article>
      {:else}
        <p class="text-sm text-slate-500">No completed items yet.</p>
      {/each}
    </div>
  </section>
</main>

<!-- Add item -->
{#if showAdd}
  <div class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/40 p-4">
    <form method="POST" action="?/createItem" use:enhance={() => async ({ result, update }) => { await update(); if (result.type === 'success') showAdd = false; }} class="w-full max-w-md space-y-3 rounded-2xl bg-white p-6 shadow-xl">
      <h2 class="text-lg font-semibold text-slate-900">Add item</h2>
      <div class="rounded-lg bg-slate-50 p-3">
        <label class="block text-xs font-medium text-slate-600" for="ai-text">Paste text to auto-fill with AI (optional)</label>
        <div class="mt-1 flex gap-2">
          <input id="ai-text" bind:value={aiText} placeholder="e.g. Sony WH-1000XM5 headphones" class="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
          <button type="button" onclick={aiCategorise} disabled={aiBusy} class="rounded-lg border border-slate-300 px-3 py-1.5 text-sm disabled:opacity-50">{aiBusy ? '...' : 'AI fill'}</button>
        </div>
        {#if aiMsg}<p class="mt-1 text-xs text-slate-500">{aiMsg}</p>{/if}
      </div>
      <input type="hidden" name="aiSuggested" value={aiSuggested} />
      <div><label class="block text-sm font-medium text-slate-700" for="a-name">Name</label><input id="a-name" name="name" required bind:value={addName} class={inputCls} /></div>
      <div>
        <label class="block text-sm font-medium text-slate-700" for="a-price">Price (LKR) {addZone === 'flash' ? '(optional)' : ''}</label>
        <input id="a-price" name="price" type="number" min="0" step="0.01" required={addZone !== 'flash'} bind:value={addPrice} class={inputCls} />
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-700" for="a-zone">Zone</label>
        <select id="a-zone" name="zone" bind:value={addZone} class={inputCls}>
          <option value="wishlist">Wishlist</option><option value="saving">Saving For</option><option value="flash">⚡ Flash</option>
        </select>
      </div>
      <div>
        <span class="block text-sm font-medium text-slate-700">Priority</span>
        <div class="mt-1 flex gap-2">
          {#each [[1, '! Urgent'], [2, '• Normal'], [3, '↓ Low']] as [v, label] (v)}
            <label class="cursor-pointer rounded-md border px-3 py-1 text-sm {addPriority === v ? 'border-slate-500 bg-slate-200' : 'border-slate-300'}">
              <input type="radio" name="priority" value={v} bind:group={addPriority} class="hidden" />{label}
            </label>
          {/each}
        </div>
      </div>
      <div><label class="block text-sm font-medium text-slate-700" for="a-url">URL</label><input id="a-url" name="url" class={inputCls} /></div>
      <div><label class="block text-sm font-medium text-slate-700" for="a-notes">Notes</label><textarea id="a-notes" name="notes" rows="2" class={inputCls}></textarea></div>
      <div class="flex justify-end gap-2">
        <button type="button" onclick={() => (showAdd = false)} class={cancelCls}>Cancel</button>
        <button class={primaryCls}>Save</button>
      </div>
    </form>
  </div>
{/if}

<!-- Edit item -->
{#if editing}
  <div class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/40 p-4">
    <form method="POST" action="?/editItem" use:enhance={() => async ({ result, update }) => { await update(); if (result.type === 'success') editing = null; }} class="w-full max-w-md space-y-3 rounded-2xl bg-white p-6 shadow-xl">
      <input type="hidden" name="id" value={editing.id} />
      <h2 class="text-lg font-semibold text-slate-900">Edit item</h2>
      <div><label class="block text-sm font-medium text-slate-700" for="e-name">Name</label><input id="e-name" name="name" required value={editing.name} class={inputCls} /></div>
      <div><label class="block text-sm font-medium text-slate-700" for="e-price">Price (LKR)</label><input id="e-price" name="price" type="number" min="0" step="0.01" value={editing.priceMinor / 100} class={inputCls} /></div>
      <div>
        <label class="block text-sm font-medium text-slate-700" for="e-zone">Zone</label>
        <select id="e-zone" name="zone" value={editing.zone} class={inputCls}>
          <option value="wishlist">Wishlist</option><option value="saving">Saving For</option><option value="flash">⚡ Flash</option>
        </select>
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-700" for="e-pri">Priority</label>
        <select id="e-pri" name="priority" value={editing.priority} class={inputCls}>
          <option value={1}>! Urgent</option><option value={2}>• Normal</option><option value={3}>↓ Low</option>
        </select>
      </div>
      <div><label class="block text-sm font-medium text-slate-700" for="e-url">URL</label><input id="e-url" name="url" value={editing.url} class={inputCls} /></div>
      <div><label class="block text-sm font-medium text-slate-700" for="e-notes">Notes</label><textarea id="e-notes" name="notes" rows="3" class={inputCls}>{editing.notes}</textarea></div>
      <div class="flex justify-end gap-2">
        <button type="button" onclick={() => (editing = null)} class={cancelCls}>Cancel</button>
        <button class={primaryCls}>Save changes</button>
      </div>
    </form>
  </div>
{/if}

<!-- Start saving (with AI challenge question) -->
{#if starting}
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
    <form method="POST" action="?/startSaving" use:enhance={() => async ({ update }) => { await update(); starting = null; }} class="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl">
      <input type="hidden" name="id" value={starting.id} />
      <h2 class="text-lg font-semibold text-slate-900">Start saving for {starting.name}?</h2>
      <div class="rounded-lg bg-amber-50 p-3 text-sm text-slate-800">
        {#if questionLoading}Thinking of a good question…{:else}{question || 'Is this something you really want to commit to?'}{/if}
      </div>
      <div class="flex justify-end gap-2">
        <button type="button" onclick={() => (starting = null)} class={cancelCls}>Not now</button>
        <button class={primaryCls}>Start Saving</button>
      </div>
    </form>
  </div>
{/if}

<!-- Complete -->
{#if completing}
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
    <form method="POST" action="?/completeItem" use:enhance={() => async ({ result, update }) => { await update(); if (result.type === 'success') completing = null; }} class="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl">
      <input type="hidden" name="id" value={completing.id} />
      <h2 class="text-lg font-semibold text-slate-900">Complete item</h2>
      <p class="text-sm text-slate-600">Mark <b>{completing.name}</b> as completed? This records it as bought directly.</p>
      {#if completing.priceMinor > 0}
        <input type="hidden" name="price" value={completing.priceMinor / 100} />
      {:else}
        <div><label class="block text-sm font-medium text-slate-700" for="c-price">Price (LKR)</label><input id="c-price" name="price" type="number" min="0.01" step="0.01" required bind:value={completePrice} class={inputCls} /></div>
      {/if}
      <div class="flex justify-end gap-2">
        <button type="button" onclick={() => (completing = null)} class={cancelCls}>Cancel</button>
        <button class={primaryCls}>Confirm Complete</button>
      </div>
    </form>
  </div>
{/if}

<!-- Remove -->
{#if removing}
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
    <form method="POST" action="?/removeItem" use:enhance={() => async ({ update }) => { await update(); removing = null; }} class="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl">
      <input type="hidden" name="id" value={removing.id} />
      <h2 class="text-lg font-semibold text-slate-900">Remove item</h2>
      <p class="text-sm text-slate-600">Are you sure you want to remove <b>{removing.name}</b>?</p>
      <div class="flex justify-end gap-2">
        <button type="button" onclick={() => (removing = null)} class={cancelCls}>Cancel</button>
        <button class="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white">Remove</button>
      </div>
    </form>
  </div>
{/if}

<!-- Quick add savings -->
{#if savingTo}
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
    <form method="POST" action="?/addSavings" use:enhance={() => async ({ result, update }) => { await update(); if (result.type === 'success') savingTo = null; }} class="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl">
      <input type="hidden" name="id" value={savingTo.id} />
      <h2 class="text-lg font-semibold text-slate-900">Add savings</h2>
      <p class="text-sm text-slate-600">Add funds to {savingTo.name}</p>
      <div><label class="block text-sm font-medium text-slate-700" for="s-amt">Amount (LKR)</label><input id="s-amt" name="amount" type="number" min="0.01" step="0.01" required bind:value={savingAmount} class={inputCls} /></div>
      <div class="flex justify-end gap-2">
        <button type="button" onclick={() => (savingTo = null)} class={cancelCls}>Cancel</button>
        <button class={primaryCls}>Add Savings</button>
      </div>
    </form>
  </div>
{/if}

<!-- Log funds / allocate -->
{#if showLogFunds}
  <div class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/40 p-4">
    <form method="POST" action="?/logFunds" use:enhance={() => async ({ result, update }) => { await update(); if (result.type === 'success') showLogFunds = false; }} class="w-full max-w-lg space-y-3 rounded-2xl bg-white p-6 shadow-xl">
      <h2 class="text-lg font-semibold text-slate-900">Add savings / log income</h2>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block text-sm font-medium text-slate-700" for="f-amt">Amount (LKR)</label><input id="f-amt" name="amount" type="number" min="0.01" step="0.01" required bind:value={fundAmount} class={inputCls} /></div>
        <div><label class="block text-sm font-medium text-slate-700" for="f-src">Source</label><input id="f-src" name="source" bind:value={fundSource} class={inputCls} /></div>
      </div>
      <input type="hidden" name="allocations" value={allocJson} />
      <input type="hidden" name="aiAssisted" value={fundAi} />
      <div class="flex items-center justify-between">
        <span class="text-sm font-medium text-slate-700">Allocate to goals (optional)</span>
        <button type="button" onclick={aiAllocate} disabled={fundAiBusy || saving.length === 0} class="rounded-lg border border-slate-300 px-3 py-1 text-xs disabled:opacity-50">{fundAiBusy ? '...' : '✨ Suggest with AI'}</button>
      </div>
      {#if fundAiMsg}<p class="text-xs text-slate-500">{fundAiMsg}</p>{/if}
      <div class="max-h-60 space-y-2 overflow-y-auto">
        {#each saving as item (item.id)}
          <div class="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-2">
            <div class="text-sm"><p class="font-medium text-slate-900">{item.name}</p><p class="text-xs text-slate-500">Needs {formatLkr(Math.max(item.priceMinor - item.fundedMinor, 0))}</p></div>
            <input type="number" min="0" step="0.01" placeholder="0" bind:value={alloc[item.id]} class="w-28 rounded-lg border border-slate-300 px-2 py-1 text-sm" />
          </div>
        {:else}
          <p class="text-xs text-slate-500">No saving goals yet — the full amount stays as available savings.</p>
        {/each}
      </div>
      <p class="text-xs {allocTotal > Number(fundAmount || 0) ? 'text-red-600' : 'text-slate-500'}">
        Allocated {allocTotal.toFixed(2)} of {Number(fundAmount || 0).toFixed(2)}; the rest stays unallocated.
      </p>
      <div class="flex justify-end gap-2">
        <button type="button" onclick={() => (showLogFunds = false)} class={cancelCls}>Cancel</button>
        <button disabled={allocTotal > Number(fundAmount || 0)} class={primaryCls}>Save</button>
      </div>
    </form>
  </div>
{/if}
