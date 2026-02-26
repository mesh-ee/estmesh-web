<script lang="ts">
    import NodeCard from '$lib/components/NodeCard.svelte';
    import { goto } from '$app/navigation';

    let { data } = $props();

    let searchInput = $state('');
    let activeRoles = $state<string[]>([]);
    let showRoleFilter = $state(false);
    let selectedReceiver = $state('');
    let showReceiverFilter = $state(false);

    $effect(() => {
        searchInput = data.search;
        activeRoles = data.selectedRoles;
        selectedReceiver = data.receiver;
    });

    function buildParams(overrides: { page?: number; limit?: number; roles?: string[]; verified?: boolean; receiver?: string } = {}) {
        const params = new URLSearchParams();
        params.set('page', String(overrides.page ?? data.page));
        params.set('limit', String(overrides.limit ?? data.limit));
        if (data.search) params.set('search', data.search);
        const roles = overrides.roles ?? activeRoles;
        if (roles.length > 0) params.set('roles', roles.join(','));
        const v = overrides.verified ?? data.verified;
        if (v) params.set('verified', 'true');
        const r = overrides.receiver !== undefined ? overrides.receiver : selectedReceiver;
        if (r) params.set('receiver', r);
        return params;
    }

    function goToPage(page: number, newLimit?: number) {
        goto(`?${buildParams({ page, limit: newLimit }).toString()}`);
    }

    function handleSearch() {
        const params = new URLSearchParams();
        params.set('page', '1');
        params.set('limit', String(data.limit));
        if (searchInput.trim()) params.set('search', searchInput.trim());
        if (activeRoles.length > 0) params.set('roles', activeRoles.join(','));
        if (data.verified) params.set('verified', 'true');
        if (selectedReceiver) params.set('receiver', selectedReceiver);
        goto(`?${params.toString()}`);
    }

    function toggleVerified() {
        goto(`?${buildParams({ page: 1, verified: !data.verified }).toString()}`);
    }

    function toggleRole(role: string) {
        if (activeRoles.includes(role)) {
            activeRoles = activeRoles.filter(r => r !== role);
        } else {
            activeRoles = [...activeRoles, role];
        }
        goto(`?${buildParams({ page: 1, roles: activeRoles }).toString()}`);
    }

    function clearRoles() {
        activeRoles = [];
        goto(`?${buildParams({ page: 1, roles: [] }).toString()}`);
    }

    function selectReceiver(value: string) {
        goto(`?${buildParams({ page: 1, receiver: value }).toString()}`);
        showReceiverFilter = false;
    }

    function formatRoleName(role: string): string {
        if (role === '12') return 'CLIENT_BASE';
        return role;
    }

    const selectedReceiverName = $derived(
        data.availableReceivers.find(r => r.longId === selectedReceiver)?.name ?? null
    );
</script>

<div class="max-w-[800px] mx-auto my-8 px-4">
    <div class="flex items-center justify-between mb-6">
        <h1 class="text-2xl font-bold text-text-primary m-0">Nodes</h1>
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

    <div class="flex gap-2 mb-6">
        <input
            type="text"
            placeholder="Search nodes..."
            bind:value={searchInput}
            onkeydown={(e) => e.key === 'Enter' && handleSearch()}
            class="flex-1 py-2.5 px-4 bg-bg-tertiary border border-border rounded-lg text-text-primary text-sm placeholder:text-text-muted focus:outline-none focus:border-accent transition-colors"
        />
        <button
            onclick={handleSearch}
            class="py-2.5 px-5 bg-accent text-bg-primary border-none rounded-lg text-sm font-semibold cursor-pointer hover:bg-accent-hover transition-colors"
        >
            Search
        </button>
    </div>

    <div class="mb-4 flex flex-col gap-2">
        <div class="flex gap-2 flex-wrap">
            <button
                onclick={toggleVerified}
                class="flex items-center gap-2 py-2 px-4 rounded-lg text-sm font-medium cursor-pointer transition-all {data.verified ? 'bg-accent text-bg-primary' : 'bg-bg-tertiary border border-border text-text-primary hover:bg-bg-hover hover:border-accent'}"
            >
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
                </svg>
                Verified
            </button>
            <button
                onclick={() => { showRoleFilter = !showRoleFilter; showReceiverFilter = false; }}
                class="flex items-center gap-2 py-2 px-4 bg-bg-tertiary border border-border rounded-lg text-text-primary text-sm font-medium cursor-pointer hover:bg-bg-hover hover:border-accent transition-all"
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
                Filter by Role
                {#if activeRoles.length > 0}
                    <span class="text-xs bg-accent/20 text-accent px-1.5 py-0.5 rounded">{activeRoles.length}</span>
                {/if}
            </button>
            <button
                onclick={() => { showReceiverFilter = !showReceiverFilter; showRoleFilter = false; }}
                class="flex items-center gap-2 py-2 px-4 bg-bg-tertiary border border-border rounded-lg text-text-primary text-sm font-medium cursor-pointer hover:bg-bg-hover hover:border-accent transition-all"
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                Filter by Receiver
                {#if selectedReceiver}
                    <span class="text-xs bg-accent/20 text-accent px-1.5 py-0.5 rounded">{selectedReceiverName}</span>
                {/if}
            </button>
        </div>

        {#if showRoleFilter}
            <div class="p-4 bg-bg-secondary border border-border rounded-xl">
                <div class="flex items-center justify-between mb-3">
                    <span class="text-sm text-text-secondary font-medium">Node Roles</span>
                    {#if activeRoles.length > 0}
                        <button
                            onclick={clearRoles}
                            class="text-xs text-text-muted hover:text-accent cursor-pointer transition-colors"
                        >
                            Clear all
                        </button>
                    {/if}
                </div>
                <div class="flex flex-wrap gap-2">
                    {#each data.availableRoles as role}
                        <button
                            onclick={() => toggleRole(role)}
                            class="px-3 py-1.5 rounded-lg text-sm font-medium cursor-pointer transition-all {activeRoles.includes(role) ? 'bg-accent text-bg-primary' : 'bg-bg-tertiary text-text-secondary border border-border hover:bg-bg-hover hover:border-accent'}"
                        >
                            {formatRoleName(role)}
                        </button>
                    {/each}
                </div>
            </div>
        {/if}

        {#if showReceiverFilter}
            <div class="p-4 bg-bg-secondary border border-border rounded-xl">
                <div class="flex items-center justify-between mb-3">
                    <span class="text-sm text-text-secondary font-medium">Heard by Receiver</span>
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
        {#each data.nodes as node}
            <NodeCard {node} timestamp={node.updated_at} />
        {/each}

        {#if data.nodes.length === 0}
            <p class="text-center text-text-muted py-12">No nodes found</p>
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
