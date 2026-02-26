<script lang="ts">
    import Avatar from '$lib/components/Avatar.svelte';
    import Modal from '$lib/components/Modal.svelte';
    import { timeAgo } from '$lib/utils/time';
    import { invalidateAll } from '$app/navigation';

    let { data } = $props();

    let actionLoading = $state<number | null>(null);
    let actionError = $state('');
    let deleteConfirmId = $state<number | null>(null);
    let deleting = $state(false);

    async function handleMqttAction(requestId: number, approved: boolean) {
        actionLoading = requestId;
        actionError = '';

        try {
            const res = await fetch(`/api/mqtt-request/${requestId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ approved })
            });
            const result = await res.json();

            if (!res.ok) {
                actionError = result.error || 'Failed to update request';
                actionLoading = null;
                return;
            }

            await invalidateAll();
        } catch {
            actionError = 'Something went wrong';
        }
        actionLoading = null;
    }

    async function handleDelete() {
        if (deleteConfirmId === null) return;
        deleting = true;
        actionError = '';

        try {
            const res = await fetch(`/api/mqtt-request/${deleteConfirmId}`, { method: 'DELETE' });
            const result = await res.json();

            if (!res.ok) {
                actionError = result.error || 'Failed to delete request';
                deleting = false;
                deleteConfirmId = null;
                return;
            }

            deleteConfirmId = null;
            await invalidateAll();
        } catch {
            actionError = 'Something went wrong';
        }
        deleting = false;
    }
</script>

<div class="max-w-[800px] mx-auto my-8 px-4">
    <div class="flex items-center justify-between mb-6">
        <h1 class="text-2xl font-bold text-text-primary m-0">Admin Dashboard</h1>
        <span class="text-text-muted text-sm">{data.users.length} registered users</span>
    </div>

    <div class="bg-bg-secondary rounded-2xl border border-border p-6">
        <h2 class="text-lg font-bold text-text-primary mb-4">Registered Users</h2>
        <div class="flex flex-col gap-2">
            {#each data.users as user}
                <a
                    href="/user/{user.id}"
                    class="flex items-center gap-3 py-3 px-4 bg-bg-tertiary border border-transparent rounded-lg no-underline transition-all hover:bg-bg-hover hover:border-accent"
                >
                    <Avatar src={user.profilePic} fallback={user.username} size="sm" />
                    <div class="flex-1 min-w-0">
                        <div class="flex items-center gap-2">
                            <span class="font-medium text-text-primary truncate">{user.username}</span>
                            {#if user.isAdmin}
                                <span class="text-xs bg-accent/20 text-accent px-1.5 py-0.5 rounded flex-shrink-0">Admin</span>
                            {/if}
                        </div>
                        {#if user.email}
                            <span class="text-text-muted text-sm">{user.email}</span>
                        {/if}
                    </div>
                    <span class="text-text-muted text-xs flex-shrink-0" title={user.createdAt}>
                        {timeAgo(user.createdAt)}
                    </span>
                </a>
            {/each}

            {#if data.users.length === 0}
                <p class="text-center text-text-muted py-12">No registered users</p>
            {/if}
        </div>
    </div>

    <div class="bg-bg-secondary rounded-2xl border border-border p-6 mt-6">
        <h2 class="text-lg font-bold text-text-primary mb-4">MQTT Requests</h2>

        {#if actionError}
            <p class="text-red-400 text-sm mb-4">{actionError}</p>
        {/if}

        <div class="flex flex-col gap-2">
            {#each data.mqttRequests as req}
                <div class="py-4 px-5 bg-bg-tertiary border border-transparent rounded-lg transition-all hover:bg-bg-hover">
                    <div class="flex items-center justify-between mb-3 flex-wrap gap-2">
                        <div class="flex items-center gap-3">
                            <Avatar src={req.profilePic} fallback={req.username} size="sm" />
                            <div>
                                <a href="/user/{req.userId}" class="font-medium text-text-primary no-underline hover:text-accent transition-colors">{req.username}</a>
                                <span class="text-text-muted text-xs ml-2" title={req.createdAt}>{timeAgo(req.createdAt)}</span>
                            </div>
                        </div>
                        <div class="flex items-center gap-2">
                            {#if req.approved === null}
                                <span class="text-xs bg-yellow-400/20 text-yellow-400 px-2 py-0.5 rounded">Pending</span>
                            {:else if req.approved}
                                <span class="text-xs bg-green-400/20 text-green-400 px-2 py-0.5 rounded">Approved</span>
                            {:else}
                                <span class="text-xs bg-red-400/20 text-red-400 px-2 py-0.5 rounded">Denied</span>
                            {/if}
                            <button
                                onclick={() => deleteConfirmId = req.id}
                                class="p-1.5 rounded-lg text-text-muted hover:text-red-400 hover:bg-red-400/10 transition-all"
                                title="Delete request"
                            >
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                                </svg>
                            </button>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm mb-3">
                        <div>
                            <span class="text-text-muted text-xs block">Node</span>
                            <a href="/node/{req.nodeId}" class="text-text-primary no-underline hover:text-accent transition-colors">{req.nodeId}</a>
                        </div>
                        <div>
                            <span class="text-text-muted text-xs block">City</span>
                            <span class="text-text-primary">{req.city}</span>
                        </div>
                        <div>
                            <span class="text-text-muted text-xs block">Nearby Nodes</span>
                            <span class="text-text-primary">{req.nearbyNodes}</span>
                        </div>
                    </div>

                    <div class="text-sm mb-3">
                        <span class="text-text-muted text-xs block mb-1">Reason</span>
                        <p class="text-text-secondary m-0">{req.reason}</p>
                    </div>

                    {#if req.approved === null}
                        <div class="flex gap-2">
                            <button
                                onclick={() => handleMqttAction(req.id, true)}
                                disabled={actionLoading === req.id}
                                class="px-4 py-1.5 bg-accent text-bg-primary rounded-lg text-sm font-semibold hover:bg-accent-hover disabled:opacity-50 transition-colors"
                            >
                                {actionLoading === req.id ? '…' : 'Approve'}
                            </button>
                            <button
                                onclick={() => handleMqttAction(req.id, false)}
                                disabled={actionLoading === req.id}
                                class="px-4 py-1.5 bg-bg-tertiary border border-border rounded-lg text-sm text-red-400 hover:bg-bg-hover hover:border-red-400 disabled:opacity-50 transition-all"
                            >
                                {actionLoading === req.id ? '…' : 'Deny'}
                            </button>
                        </div>
                    {:else if req.approvedByUsername}
                        <span class="text-text-muted text-xs">by {req.approvedByUsername}</span>
                    {/if}
                </div>
            {/each}

            {#if data.mqttRequests.length === 0}
                <p class="text-center text-text-muted py-12">No MQTT requests</p>
            {/if}
        </div>
    </div>
</div>

<Modal open={deleteConfirmId !== null} title="Delete MQTT Request" onClose={() => deleteConfirmId = null}>
    {#snippet children()}
        <div class="px-6 py-5 flex flex-col gap-4">
            <p class="text-text-secondary text-sm m-0">Are you sure you want to delete this MQTT request? This action cannot be undone.</p>
            <div class="flex gap-2">
                <button
                    onclick={handleDelete}
                    disabled={deleting}
                    class="flex-1 py-2.5 bg-red-500 text-white rounded-lg font-semibold hover:bg-red-600 disabled:opacity-50 transition-colors"
                >
                    {deleting ? 'Deleting…' : 'Delete'}
                </button>
                <button
                    onclick={() => deleteConfirmId = null}
                    disabled={deleting}
                    class="flex-1 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary hover:bg-bg-hover transition-all"
                >
                    Cancel
                </button>
            </div>
        </div>
    {/snippet}
</Modal>
