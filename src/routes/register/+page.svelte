<script lang="ts">
  import Avatar from '$lib/components/Avatar.svelte';

  let { data } = $props();

  let username = $state('');
  let email = $state('');

  $effect(() => {
    username = data.username;
    email = data.email;
  });
  let error = $state('');
  let loading = $state(false);

  async function handleSubmit(e: Event) {
    e.preventDefault();
    error = '';
    loading = true;

    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email })
      });

      const result = await response.json();

      if (!response.ok) {
        error = result.error || 'Registration failed';
        loading = false;
        return;
      }

      window.location.href = '/';
    } catch {
      error = 'Something went wrong. Please try again.';
      loading = false;
    }
  }
</script>

<div class="min-h-[calc(100vh-80px)] flex items-center justify-center py-8 px-4">
  <div class="bg-bg-secondary rounded-2xl border border-border p-4 sm:p-10 w-full max-w-[420px]">
    <div class="text-center mb-8">
      {#if data.profile_pic}
        <div class="flex justify-center mb-6">
          <Avatar src={data.profile_pic} fallback={username || 'U'} size="lg" border />
        </div>
      {/if}
      <h1 class="m-0 mb-2 text-2xl text-text-primary">Complete Your Profile</h1>
      <p class="m-0 text-text-secondary">Just a few more details to get started</p>
    </div>

    <form onsubmit={handleSubmit}>
      {#if error}
        <div class="bg-error-bg text-error py-3.5 px-4 rounded-lg mb-6 text-center">{error}</div>
      {/if}

      <div class="mb-6">
        <label for="username" class="block mb-2 font-medium text-text-primary text-sm">Username</label>
        <input
          type="text"
          id="username"
          bind:value={username}
          required
          minlength="3"
          maxlength="32"
          placeholder="Choose a username"
          class="w-full py-3.5 px-4 bg-bg-tertiary border border-border rounded-lg text-base text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent transition-colors"
        />
      </div>

      <div class="mb-6">
        <label for="email" class="block mb-2 font-medium text-text-primary text-sm">Email</label>
        <input
          type="email"
          id="email"
          bind:value={email}
          required
          placeholder="Enter your email"
          class="w-full py-3.5 px-4 bg-bg-tertiary border border-border rounded-lg text-base text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent transition-colors"
        />
      </div>

      <button type="submit" disabled={loading} class="w-full py-4 bg-accent text-bg-primary border-none rounded-lg text-base font-semibold cursor-pointer hover:bg-accent-hover hover:-translate-y-0.5 disabled:opacity-60 disabled:cursor-not-allowed transition-all">
        {loading ? 'Creating account...' : 'Create Account'}
      </button>
    </form>
  </div>
</div>
