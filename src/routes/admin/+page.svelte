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

    // Collapsible users box
    let usersOpen = $state(false);

    // Force assign state
    let userSearch = $state('');
    let nodeSearch = $state('');
    let selectedUser = $state<{ id: number; username: string; profilePic: string | null } | null>(null);
    let selectedNode = $state<{ id: number; longName: string | null; shortName: string | null } | null>(null);
    let nodeResults = $state<Array<{ id: number; longName: string | null; shortName: string | null }>>([]);
    let showUserDropdown = $state(false);
    let showNodeDropdown = $state(false);
    let assignLoading = $state(false);
    let assignError = $state('');
    let assignSuccess = $state('');
    let nodeDebounce: ReturnType<typeof setTimeout> | null = null;

    const filteredUsers = $derived(
        userSearch.trim().length > 0
            ? data.users.filter(u => u.username.toLowerCase().includes(userSearch.toLowerCase())).slice(0, 8)
            : []
    );

    function onUserInput() {
        selectedUser = null;
        assignSuccess = '';
        showUserDropdown = userSearch.trim().length > 0;
    }

    function selectUser(user: { id: number; username: string; profilePic: string | null }) {
        selectedUser = user;
        userSearch = user.username;
        showUserDropdown = false;
    }

    function clearUser() {
        selectedUser = null;
        userSearch = '';
        showUserDropdown = false;
    }

    function onUserBlur() {
        setTimeout(() => { showUserDropdown = false; }, 150);
    }

    function onNodeInput() {
        selectedNode = null;
        assignSuccess = '';
        if (nodeDebounce) clearTimeout(nodeDebounce);
        if (!nodeSearch.trim()) {
            nodeResults = [];
            showNodeDropdown = false;
            return;
        }
        nodeDebounce = setTimeout(async () => {
            const res = await fetch(`/api/admin/search-nodes?search=${encodeURIComponent(nodeSearch)}`);
            if (res.ok) {
                const result = await res.json();
                nodeResults = result.nodes ?? [];
                showNodeDropdown = nodeResults.length > 0;
            }
        }, 300);
    }

    function selectNode(node: { id: number; longName: string | null; shortName: string | null }) {
        selectedNode = node;
        nodeSearch = node.longName || node.shortName || String(node.id);
        showNodeDropdown = false;
    }

    function clearNode() {
        selectedNode = null;
        nodeSearch = '';
        nodeResults = [];
        showNodeDropdown = false;
    }

    function onNodeBlur() {
        setTimeout(() => { showNodeDropdown = false; }, 150);
    }

    async function assignNode() {
        if (!selectedUser || !selectedNode || assignLoading) return;
        assignLoading = true;
        assignError = '';
        assignSuccess = '';

        try {
            const res = await fetch('/api/admin/assign-node', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ nodeId: selectedNode.id, userId: selectedUser.id })
            });
            const result = await res.json();

            if (!res.ok) {
                assignError = result.error || 'Failed to assign node';
            } else {
                const nodeName = selectedNode.longName || selectedNode.shortName || String(selectedNode.id);
                assignSuccess = `Node "${nodeName}" assigned to ${selectedUser.username}`;
                clearUser();
                clearNode();
            }
        } catch {
            assignError = 'Something went wrong';
        }
        assignLoading = false;
    }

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

    <!-- Registered Users (collapsible) -->
    <div class="bg-bg-secondary rounded-2xl border border-border p-6">
        <button
            onclick={() => usersOpen = !usersOpen}
            class="flex items-center justify-between w-full text-left"
        >
            <h2 class="text-lg font-bold text-text-primary m-0">Registered Users</h2>
            <svg
                class="w-5 h-5 text-text-muted transition-transform duration-200 {usersOpen ? 'rotate-180' : ''}"
                fill="none" stroke="currentColor" viewBox="0 0 24 24"
            >
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/>
            </svg>
        </button>

        {#if usersOpen}
            <div class="flex flex-col gap-2 mt-4">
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
        {/if}
    </div>

    <!-- Force Assign Node to User -->
    <div class="bg-bg-secondary rounded-2xl border border-border p-6 mt-6">
        <h2 class="text-lg font-bold text-text-primary mb-4">Force Assign Node to User</h2>

        {#if assignError}
            <p class="text-error text-sm mb-4">{assignError}</p>
        {/if}
        {#if assignSuccess}
            <p class="text-accent text-sm mb-4">{assignSuccess}</p>
        {/if}

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <!-- User search -->
            <div>
                <label for="assign-user-search" class="text-text-muted text-xs block mb-1.5">User</label>
                <div class="relative">
                    <div class="flex items-center gap-2">
                        <input
                            id="assign-user-search"
                            type="text"
                            placeholder="Search users..."
                            bind:value={userSearch}
                            oninput={onUserInput}
                            onfocus={() => { if (userSearch.trim() && !selectedUser) showUserDropdown = true; }}
                            onblur={onUserBlur}
                            class="flex-1 px-3 py-2 bg-bg-tertiary border rounded-lg text-text-primary text-sm placeholder:text-text-muted focus:outline-none transition-colors {selectedUser ? 'border-accent' : 'border-border focus:border-accent'}"
                        />
                        {#if selectedUser}
                            <button onclick={clearUser} class="p-1.5 text-text-muted hover:text-text-primary transition-colors flex-shrink-0" title="Clear">
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                                </svg>
                            </button>
                        {/if}
                    </div>
                    {#if showUserDropdown && filteredUsers.length > 0}
                        <div class="absolute top-full left-0 right-0 z-20 mt-1 bg-bg-secondary border border-border rounded-lg overflow-hidden shadow-xl max-h-48 overflow-y-auto">
                            {#each filteredUsers as user}
                                <button
                                    onclick={() => selectUser(user)}
                                    class="flex items-center gap-2 w-full px-3 py-2 text-left hover:bg-bg-hover transition-colors"
                                >
                                    <Avatar src={user.profilePic} fallback={user.username} size="sm" />
                                    <span class="text-text-primary text-sm truncate">{user.username}</span>
                                    {#if user.isAdmin}
                                        <span class="text-xs bg-accent/20 text-accent px-1 py-0.5 rounded ml-auto flex-shrink-0">Admin</span>
                                    {/if}
                                </button>
                            {/each}
                        </div>
                    {/if}
                </div>
            </div>

            <!-- Node search -->
            <div>
                <label for="assign-node-search" class="text-text-muted text-xs block mb-1.5">Node</label>
                <div class="relative">
                    <div class="flex items-center gap-2">
                        <input
                            id="assign-node-search"
                            type="text"
                            placeholder="Search nodes..."
                            bind:value={nodeSearch}
                            oninput={onNodeInput}
                            onfocus={() => { if (nodeSearch.trim() && !selectedNode && nodeResults.length > 0) showNodeDropdown = true; }}
                            onblur={onNodeBlur}
                            class="flex-1 px-3 py-2 bg-bg-tertiary border rounded-lg text-text-primary text-sm placeholder:text-text-muted focus:outline-none transition-colors {selectedNode ? 'border-accent' : 'border-border focus:border-accent'}"
                        />
                        {#if selectedNode}
                            <button onclick={clearNode} class="p-1.5 text-text-muted hover:text-text-primary transition-colors flex-shrink-0" title="Clear">
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                                </svg>
                            </button>
                        {/if}
                    </div>
                    {#if showNodeDropdown && nodeResults.length > 0}
                        <div class="absolute top-full left-0 right-0 z-20 mt-1 bg-bg-secondary border border-border rounded-lg overflow-hidden shadow-xl max-h-48 overflow-y-auto">
                            {#each nodeResults as node}
                                <button
                                    onclick={() => selectNode(node)}
                                    class="flex flex-col w-full px-3 py-2 text-left hover:bg-bg-hover transition-colors"
                                >
                                    <span class="text-text-primary text-sm truncate">{node.longName || node.shortName || node.id}</span>
                                    {#if node.longName && node.shortName}
                                        <span class="text-text-muted text-xs">{node.shortName}</span>
                                    {/if}
                                </button>
                            {/each}
                        </div>
                    {/if}
                </div>
            </div>
        </div>

        <div class="mt-4">
            <button
                onclick={assignNode}
                disabled={!selectedUser || !selectedNode || assignLoading}
                class="px-5 py-2 bg-accent text-bg-primary rounded-lg font-semibold text-sm hover:bg-accent-hover disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
                {assignLoading ? 'Assigning…' : 'Assign Node'}
            </button>
        </div>
    </div>

    <!-- MQTT Requests -->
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
