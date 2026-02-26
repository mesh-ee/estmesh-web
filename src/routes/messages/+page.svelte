<script lang="ts">
    import MessageCard from '$lib/components/MessageCard.svelte';
    import { goto } from '$app/navigation';

    let { data } = $props();

    let selectedReceiver = $state(data.receiver);
    let showReceiverFilter = $state(false);

    $effect(() => {
        selectedReceiver = data.receiver;
    });

    function buildParams(overrides: { page?: number; limit?: number; receiver?: string } = {}) {
        const params = new URLSearchParams();
        params.set('page', String(overrides.page ?? data.page));
        params.set('limit', String(overrides.limit ?? data.limit));
        const r = overrides.receiver !== undefined ? overrides.receiver : selectedReceiver;
        if (r) params.set('receiver', r);
        return params;
    }

    function goToPage(page: number, newLimit?: number) {
        goto(`?${buildParams({ page, limit: newLimit }).toString()}`);
    }

    function selectReceiver(value: string) {
        goto(`?${buildParams({ page: 1, receiver: value }).toString()}`);
        showReceiverFilter = false;
    }

    const selectedReceiverName = $derived(
        data.availableReceivers.find(r => r.longId === selectedReceiver)?.name ?? null
    );
</script>

<div class="max-w-[800px] mx-auto my-8 px-4">
    <div class="flex items-center justify-between mb-6">
        <h1 class="text-2xl font-bold text-text-primary m-0">Messages</h1>
        <div class="flex items-center gap-2">
            <label for="limit-select" class="text-text-secondary text-sm">Per page:</label>
            <select
                id="limit-select"
                class="bg-bg-tertiary border border-border rounded-lg px-3 py-1.5 text-text-primary text-sm focus:outline-none focus:border-accent transition-colors cursor-pointer"
                onchange={(e) => goToPage(1, parseInt(e.currentTarget.value))}
                bind:value={data.limit}
            >
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
            </select>
        </div>
    </div>

    <div class="mb-4">
        <div class="flex gap-2">
            <button
                onclick={() => showReceiverFilter = !showReceiverFilter}
                class="flex items-center gap-2 py-2 px-4 bg-bg-tertiary border border-border rounded-lg text-text-primary text-sm font-medium cursor-pointer hover:bg-bg-hover hover:border-accent transition-all"
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
                Filter by Receiver
                {#if selectedReceiver}
                    <span class="text-xs bg-accent/20 text-accent px-1.5 py-0.5 rounded">{selectedReceiverName}</span>
                {/if}
            </button>
        </div>

        {#if showReceiverFilter}
            <div class="mt-2 p-4 bg-bg-secondary border border-border rounded-xl">
                <div class="flex items-center justify-between mb-3">
                    <span class="text-sm text-text-secondary font-medium">Receiver</span>
                    {#if selectedReceiver}
                        <button
                            onclick={() => selectReceiver('')}
                            class="text-xs text-text-muted hover:text-accent cursor-pointer transition-colors"
                        >
                            Clear
                        </button>
                    {/if}
                </div>
                <div class="flex flex-wrap gap-2">
                    <button
                        onclick={() => selectReceiver('')}
                        class="px-3 py-1.5 rounded-lg text-sm font-medium cursor-pointer transition-all {!selectedReceiver ? 'bg-accent text-bg-primary' : 'bg-bg-tertiary text-text-secondary border border-border hover:bg-bg-hover hover:border-accent'}"
                    >
                        All
                    </button>
                    {#each data.availableReceivers as receiver}
                        <button
                            onclick={() => selectReceiver(receiver.longId)}
                            class="px-3 py-1.5 rounded-lg text-sm font-medium cursor-pointer transition-all {selectedReceiver === receiver.longId ? 'bg-accent text-bg-primary' : 'bg-bg-tertiary text-text-secondary border border-border hover:bg-bg-hover hover:border-accent'}"
                        >
                            {receiver.name}
                        </button>
                    {/each}
                </div>
            </div>
        {/if}
    </div>

    <div class="flex flex-col gap-2">
        {#each data.messages as message}
            <MessageCard {message} />
        {/each}

        {#if data.messages.length === 0}
            <p class="text-center text-text-muted py-12">No messages found</p>
        {/if}
    </div>

    <div class="flex items-center justify-center gap-3 mt-8">
        <button
            class="py-2.5 px-5 bg-bg-tertiary border border-border rounded-lg text-text-primary text-sm font-medium cursor-pointer hover:bg-bg-hover hover:border-accent disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            onclick={() => goToPage(data.page - 1)}
            disabled={data.page <= 1}
        >
            Previous
        </button>
        <span class="text-text-secondary text-sm px-2">Page {data.page} of {data.totalPages}</span>
        <button
            class="py-2.5 px-5 bg-bg-tertiary border border-border rounded-lg text-text-primary text-sm font-medium cursor-pointer hover:bg-bg-hover hover:border-accent disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            onclick={() => goToPage(data.page + 1)}
            disabled={data.page >= data.totalPages}
        >
            Next
        </button>
    </div>
</div>
