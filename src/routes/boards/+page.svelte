<script lang="ts">
  import { enhance } from '$app/forms';
  import { invalidateAll } from '$app/navigation';
  import { formatLkr } from '$lib/utils/money';

  let { data, form } = $props();
  let dragOver = $state<string | null>(null);
  let moveForm: HTMLFormElement;
  let moveItemId = $state('');
  let moveBoardId = $state('');
  let renaming = $state<{ id: number; name: string } | null>(null);
  let deleting = $state<{ id: number; name: string } | null>(null);

  const columns = $derived([
    { key: '', name: 'Unassigned', rename: false, id: 0 },
    ...data.boards.map((b) => ({ key: String(b.id), name: b.name, rename: true, id: b.id })),
  ]);

  const itemsFor = (key: string) =>
    data.items.filter((i) => (i.boardId ? String(i.boardId) : '') === key);

  function drop(e: DragEvent, key: string) {
    e.preventDefault();
    dragOver = null;
    const id = e.dataTransfer?.getData('text/plain');
    if (!id) return;
    moveItemId = id;
    moveBoardId = key;
    queueMicrotask(() => moveForm.requestSubmit());
  }
</script>

<main class="mx-auto max-w-6xl space-y-6 p-4 md:p-6">
  <header class="flex flex-wrap items-center justify-between gap-3">
    <div>
      <h1 class="text-2xl font-bold text-slate-900">Custom Boards</h1>
      <p class="text-sm text-slate-600">Organize your items into custom lists — drag items between boards</p>
    </div>
    <div class="flex flex-wrap items-center gap-2">
      <a href="/" class="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700">Back to Home</a>
      <form method="POST" action="?/createBoard" use:enhance class="flex gap-2">
        <input name="name" required placeholder="New board name..." class="rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
        <button class="rounded-lg bg-[#0F6E56] px-3 py-1.5 text-sm font-semibold text-white">Create</button>
      </form>
    </div>
  </header>

  {#if form?.error}<p class="text-sm text-red-600">{form.error}</p>{/if}

  <form bind:this={moveForm} method="POST" action="?/moveItem" use:enhance={() => async ({ update }) => { await update(); await invalidateAll(); }} class="hidden">
    <input name="itemId" value={moveItemId} />
    <input name="boardId" value={moveBoardId} />
  </form>

  <div class="grid gap-4 md:grid-cols-3">
    {#each columns as col (col.key)}
      <section
        role="list"
        ondragover={(e) => { e.preventDefault(); dragOver = col.key; }}
        ondragleave={() => (dragOver = null)}
        ondrop={(e) => drop(e, col.key)}
        class="min-h-40 space-y-2 rounded-2xl border p-3 shadow-sm {dragOver === col.key ? 'border-[#0F6E56] bg-emerald-50' : 'border-slate-200 bg-white'}"
      >
        <div class="flex items-center justify-between">
          <h2 class="font-semibold text-slate-900">{col.name}</h2>
          <div class="flex items-center gap-2">
            <span class="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{itemsFor(col.key).length}</span>
            {#if col.rename}
              <button type="button" title="Rename board" aria-label="Rename board" onclick={() => (renaming = { id: col.id, name: col.name })} class="text-slate-500 hover:text-slate-900">✎</button>
              <button type="button" title="Delete board" aria-label="Delete board" onclick={() => (deleting = { id: col.id, name: col.name })} class="text-slate-500 hover:text-red-600">🗑</button>
            {/if}
          </div>
        </div>
        {#each itemsFor(col.key) as item (item.id)}
          <article
            role="listitem"
            draggable="true"
            ondragstart={(e) => e.dataTransfer?.setData('text/plain', String(item.id))}
            class="cursor-grab rounded-xl border border-slate-200 bg-slate-50 p-2.5 active:cursor-grabbing"
          >
            <p class="text-sm font-medium text-slate-900">{item.name}</p>
            <p class="text-xs text-slate-600">{item.priceMinor > 0 ? formatLkr(item.priceMinor) : 'No price set'}</p>
          </article>
        {:else}
          <p class="text-xs text-slate-500">Drop items here</p>
        {/each}
      </section>
    {/each}
  </div>
</main>

{#if renaming}
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
    <form method="POST" action="?/renameBoard" use:enhance={() => async ({ update }) => { await update(); renaming = null; }} class="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6 shadow-xl">
      <input type="hidden" name="id" value={renaming.id} />
      <h2 class="text-lg font-semibold">Rename board</h2>
      <input name="name" required value={renaming.name} class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
      <div class="flex justify-end gap-2">
        <button type="button" onclick={() => (renaming = null)} class="rounded-lg border border-slate-300 px-4 py-2 text-sm">Cancel</button>
        <button class="rounded-lg bg-[#0F6E56] px-4 py-2 text-sm font-semibold text-white">Save</button>
      </div>
    </form>
  </div>
{/if}

{#if deleting}
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
    <form method="POST" action="?/deleteBoard" use:enhance={() => async ({ update }) => { await update(); deleting = null; }} class="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6 shadow-xl">
      <input type="hidden" name="id" value={deleting.id} />
      <h2 class="text-lg font-semibold">Delete board</h2>
      <p class="text-sm text-slate-600">Delete <b>{deleting.name}</b>? Its items move back to Unassigned.</p>
      <div class="flex justify-end gap-2">
        <button type="button" onclick={() => (deleting = null)} class="rounded-lg border border-slate-300 px-4 py-2 text-sm">Cancel</button>
        <button class="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white">Delete</button>
      </div>
    </form>
  </div>
{/if}
