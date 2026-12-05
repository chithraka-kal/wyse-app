<script lang="ts">
  import { enhance } from '$app/forms';

  let { form } = $props();
  let mode = $state<'login' | 'register'>('login');
  let submitting = $state(false);
</script>

<main class="flex min-h-screen items-center justify-center p-4">
  <form
    method="POST"
    action={mode === 'login' ? '?/login' : '?/register'}
    use:enhance={() => {
      submitting = true;
      return async ({ update }) => {
        await update();
        submitting = false;
      };
    }}
    class="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
  >
    <div>
      <p class="text-sm font-semibold text-[#0F6E56]">Wyse</p>
      <h1 class="text-2xl font-bold text-slate-900">
        {mode === 'login' ? 'Sign in' : 'Create account'}
      </h1>
      <p class="mt-1 text-sm text-slate-600">
        Each user gets a private dashboard for their own Wishlist, Saving For, and Completed items.
      </p>
    </div>

    <div class="flex gap-2">
      {#each ['login', 'register'] as m (m)}
        <button
          type="button"
          onclick={() => (mode = m as 'login' | 'register')}
          class="rounded-full px-3 py-1 text-sm font-medium {mode === m
            ? 'bg-[#0F6E56] text-white'
            : 'bg-slate-100 text-slate-700'}"
        >
          {m === 'login' ? 'Login' : 'Register'}
        </button>
      {/each}
    </div>

    {#if mode === 'register'}
      <div>
        <label class="block text-sm font-medium text-slate-700" for="displayName">Display name</label>
        <input id="displayName" name="displayName" required class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
      </div>
    {/if}
    <div>
      <label class="block text-sm font-medium text-slate-700" for="username">Username</label>
      <input id="username" name="username" required autocomplete="username" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
    </div>
    <div>
      <label class="block text-sm font-medium text-slate-700" for="password">Password</label>
      <input id="password" name="password" type="password" required autocomplete={mode === 'login' ? 'current-password' : 'new-password'} class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
    </div>

    {#if form?.error}
      <p class="text-sm text-red-600">{form.error}</p>
    {/if}

    <button
      disabled={submitting}
      class="w-full rounded-lg bg-[#0F6E56] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
    >
      {submitting ? 'Please wait...' : mode === 'login' ? 'Login' : 'Create account'}
    </button>
  </form>
</main>
