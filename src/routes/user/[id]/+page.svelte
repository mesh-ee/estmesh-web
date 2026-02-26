<script lang="ts">
  import Avatar from '$lib/components/Avatar.svelte';
  import NodeCard from '$lib/components/NodeCard.svelte';
  import Modal from '$lib/components/Modal.svelte';
  import ClaimNodeModal from '$lib/components/ClaimNodeModal.svelte';
  import { formatDateLong } from '$lib/utils/time';

  let { data } = $props();

  let showSearchModal = $state(false);
  let showClaimModal = $state(false);
  let selectedNode = $state<{ id: number; long_name: string; short_name: string } | null>(null);

  let searchQuery = $state('');
  let nodes = $state<Array<{ id: number; long_name: string; short_name: string }>>([]);
  let currentPage = $state(1);
  let totalPages = $state(1);
  let searchLoading = $state(false);

  async function fetchNodes(page = 1) {
    searchLoading = true;
    try {
      const res = await fetch(`/api/nodes?search=${encodeURIComponent(searchQuery)}&page=${page}`);
      const result = await res.json();
      if (res.ok) {
        nodes = result.nodes;
        currentPage = result.page;
        totalPages = result.totalPages;
      }
    } catch {
      console.error('Failed to fetch nodes');
    }
    searchLoading = false;
  }

  function openModal() {
    showSearchModal = true;
    selectedNode = null;
    searchQuery = '';
    fetchNodes();
  }

  function selectNode(node: { id: number; long_name: string; short_name: string }) {
    selectedNode = node;
    showSearchModal = false;
    showClaimModal = true;
  }

  function handleSearch() {
    currentPage = 1;
    fetchNodes(1);
  }

  function goToPage(page: number) {
    if (page >= 1 && page <= totalPages) {
      fetchNodes(page);
    }
  }

  async function removeNode(nodeId: number) {
    if (!confirm('Are you sure you want to remove this node?')) return;

    try {
      const res = await fetch('/api/nodes/remove', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nodeId })
      });

      if (res.ok) {
        window.location.reload();
      }
    } catch {
      console.error('Failed to remove node');
    }
  }
</script>

<div class="max-w-[600px] mx-auto my-8 px-4">
  <div class="bg-bg-secondary rounded-2xl border border-border p-4 md:p-10 text-center">
    <div class="flex justify-center mb-6">
      <Avatar src={data.profile.profile_pic} fallback={data.profile.username} size="xl" border />
    </div>

    <h1 class="text-3xl font-bold text-text-primary mb-2">{data.profile.username}</h1>

    <p class="text-text-secondary">{formatDateLong(data.profile.created_at)}</p>

    {#if data.profile.nodes && data.profile.nodes.length > 0}
      <div class="mt-8 text-left">
        <h3 class="mb-4 text-sm text-text-secondary text-center uppercase tracking-wider">Nodes</h3>
        <div class="flex flex-col gap-2">
          {#each data.profile.nodes as node}
            <NodeCard
              {node}
              accentBorder
              onRemove={data.isOwnProfile ? () => removeNode(node.id) : null}
            />
          {/each}
        </div>
      </div>
    {/if}

    {#if data.isOwnProfile}
      <button class="mt-6 py-3.5 px-8 bg-accent text-bg-primary border-none rounded-lg text-base font-semibold cursor-pointer hover:bg-accent-hover hover:-translate-y-0.5 transition-all" onclick={openModal}>Add a node</button>
    {/if}
  </div>
</div>

<Modal open={showSearchModal} title="Select a Node" onClose={() => showSearchModal = false}>
  {#snippet children()}
    <div class="flex gap-2 px-6 py-4 border-b border-border">
      <input
        type="text"
        placeholder="Search nodes..."
        bind:value={searchQuery}
        onkeydown={(e) => e.key === 'Enter' && handleSearch()}
        class="flex-1 py-3 px-4 bg-bg-tertiary border border-border rounded-lg text-text-primary text-base placeholder:text-text-muted focus:outline-none focus:border-accent"
      />
      <button onclick={handleSearch} class="py-3 px-5 bg-accent text-bg-primary border-none rounded-lg font-semibold cursor-pointer hover:bg-accent-hover transition-colors">Search</button>
    </div>

    <div class="flex-1 overflow-y-auto p-3 min-h-[200px] max-h-[300px]">
      {#if searchLoading}
        <p class="text-center text-text-secondary py-8">Loading...</p>
      {:else if nodes.length === 0}
        <p class="text-center text-text-secondary py-8">No nodes found</p>
      {:else}
        {#each nodes as node}
          <button class="flex justify-between items-center w-full py-3.5 px-4 bg-bg-tertiary border border-border rounded-lg mb-2 cursor-pointer text-left hover:bg-bg-hover hover:border-accent transition-all" onclick={() => selectNode(node)}>
            <span class="font-medium text-text-primary">{node.long_name || node.short_name || `Node ${node.id}`}</span>
            <span class="text-text-secondary text-sm">{node.short_name}</span>
          </button>
        {/each}
      {/if}
    </div>

    {#if totalPages > 1}
      <div class="flex justify-center items-center gap-4 p-4 border-t border-border">
        <button disabled={currentPage <= 1} onclick={() => goToPage(currentPage - 1)} class="py-2 px-4 bg-bg-tertiary border border-border rounded-md text-text-primary cursor-pointer hover:bg-bg-hover hover:border-accent disabled:opacity-40 disabled:cursor-not-allowed transition-all">Previous</button>
        <span class="text-text-secondary text-sm">Page {currentPage} of {totalPages}</span>
        <button disabled={currentPage >= totalPages} onclick={() => goToPage(currentPage + 1)} class="py-2 px-4 bg-bg-tertiary border border-border rounded-md text-text-primary cursor-pointer hover:bg-bg-hover hover:border-accent disabled:opacity-40 disabled:cursor-not-allowed transition-all">Next</button>
      </div>
    {/if}
  {/snippet}
</Modal>

<ClaimNodeModal
  open={showClaimModal}
  nodeId={selectedNode?.id ?? 0}
  nodeName={selectedNode?.long_name || selectedNode?.short_name || `Node ${selectedNode?.id}`}
  onClose={() => showClaimModal = false}
  onSuccess={() => window.location.reload()}
/>
