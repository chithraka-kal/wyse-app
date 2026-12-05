<script lang="ts">
  import { formatLkr } from '$lib/utils/money';

  let { data } = $props();
</script>

<main class="mx-auto max-w-4xl space-y-4 p-4 md:p-6">
  <div class="flex items-center justify-between">
    <h1 class="text-2xl font-bold text-slate-900">Funds</h1>
    <a href="/" class="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700">Back to dashboard</a>
  </div>

  <div class="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
    <table class="w-full text-left text-sm">
      <thead class="bg-slate-50 text-xs uppercase text-slate-600">
        <tr>
          <th class="px-4 py-2">Received</th>
          <th class="px-4 py-2">Amount</th>
          <th class="px-4 py-2">Unallocated</th>
          <th class="px-4 py-2">Allocations</th>
        </tr>
      </thead>
      <tbody>
        {#each data.funds as fund (fund.id)}
          <tr class="border-t border-slate-100 align-top">
            <td class="px-4 py-2">{new Date(fund.receivedAt).toLocaleDateString()}</td>
            <td class="px-4 py-2">{formatLkr(fund.amountMinor)}</td>
            <td class="px-4 py-2">{formatLkr(fund.unallocatedMinor)}</td>
            <td class="px-4 py-2">
              {#if fund.allocations.length === 0}
                <span class="text-slate-500">No allocations</span>
              {:else}
                <ul class="space-y-0.5">
                  {#each fund.allocations as a, i (i)}
                    <li>{a.itemName}: {formatLkr(a.amountMinor)}</li>
                  {/each}
                </ul>
              {/if}
            </td>
          </tr>
        {:else}
          <tr><td colspan="4" class="px-4 py-6 text-center text-slate-500">No funds logged yet.</td></tr>
        {/each}
      </tbody>
    </table>
  </div>
</main>
