<script lang="ts">
  import Avatar from '$lib/components/Avatar.svelte';
  import InfoRow from '$lib/components/InfoRow.svelte';
  import ClaimNodeModal from '$lib/components/ClaimNodeModal.svelte';
  import TelemetryBlock from '$lib/components/node_blocks/TelemetryBlock.svelte';
  import TelemetryBlockPreview from '$lib/components/node_blocks/TelemetryBlockPreview.svelte';
  import PictureBlock from '$lib/components/node_blocks/PictureBlock.svelte';
  import PictureBlockPreview from '$lib/components/node_blocks/PictureBlockPreview.svelte';
  import DescriptionBlock from '$lib/components/node_blocks/DescriptionBlock.svelte';
  import DescriptionBlockEdit from '$lib/components/node_blocks/DescriptionBlockEdit.svelte';
  import MapBlock from '$lib/components/node_blocks/MapBlock.svelte';
  import MapBlockPreview from '$lib/components/node_blocks/MapBlockPreview.svelte';
  import { marked } from 'marked';

  let { data } = $props();

  // ── Pictures ───────────────────────────────────────────────────────────────
  let uploading = $state(false);
  let uploadError = $state('');
  let nodePictures_ = $state<Array<{ id: number; url: string }>>([]);

  $effect(() => {
    nodePictures_ = [...data.node.pictures];
  });

  async function handleFileSelect(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    uploading = true;
    uploadError = '';
    const formData = new FormData();
    formData.append('picture', file);
    try {
      const res = await fetch(`/api/nodes/${data.node.id}/picture`, { method: 'POST', body: formData });
      const result = await res.json();
      if (!res.ok) uploadError = result.error || 'Failed to upload picture';
      else nodePictures_ = [...nodePictures_, { id: result.pictureId, url: result.pictureUrl }];
    } catch { uploadError = 'Failed to upload picture'; }
    uploading = false;
    input.value = '';
  }

  async function removePicture(pictureId: number) {
    try {
      const res = await fetch(`/api/nodes/${data.node.id}/picture`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pictureId })
      });
      if (res.ok) nodePictures_ = nodePictures_.filter(p => p.id !== pictureId);
    } catch { console.error('Failed to remove picture'); }
  }

  // ── Layout edit ─────────────────────────────────────────────────────────────
  const ALL_COMPONENTS = ['telemetry', 'picture', 'description', 'map'] as const;
  type ComponentId = typeof ALL_COMPONENTS[number];

  const COMPONENT_LABELS: Record<ComponentId, string> = {
    telemetry: 'Telemetry',
    picture: 'Node Picture',
    description: 'Description',
    map: 'Location Map'
  };

  let isEditing = $state(false);
  let gridSlots = $state<(ComponentId | null)[]>([null, null, null, null, null]);
  let editDescription = $state('');
  let saving = $state(false);
  let saveError = $state('');
  let descriptionPreview = $state(false);

  // ── Claim node ───────────────────────────────────────────────────────────────
  let showClaimModal = $state(false);

  const nodeName = $derived(data.node.long_name || data.node.short_name || `Node ${data.node.id}`);

  // Components not yet placed in any slot
  let panelComponents = $derived(
    (ALL_COMPONENTS as readonly ComponentId[]).filter(c => !gridSlots.includes(c))
  );

  // ── Drag state ──────────────────────────────────────────────────────────────
  type DragSource =
    | { type: 'panel'; component: ComponentId }
    | { type: 'slot'; index: number };

  let dragging = $state<DragSource | null>(null);
  let dragOverSlot = $state<number | null>(null);
  let dragOverPanel = $state(false);
  let selectedBlock = $state<ComponentId | null>(null);
  let blockModalSlotIndex = $state<number | null>(null);

  // ── Edit mode lifecycle ─────────────────────────────────────────────────────
  function enterEditMode() {
    const current = data.layout.components as (string | null)[];
    const slots: (ComponentId | null)[] = [null, null, null, null, null];
    for (let i = 0; i < Math.min(current.length, 5); i++) {
      const c = current[i];
      if (c && (ALL_COMPONENTS as readonly string[]).includes(c)) {
        slots[i] = c as ComponentId;
      }
    }
    gridSlots = slots;
    editDescription = data.layout.description ?? '';
    saveError = '';
    descriptionPreview = false;
    selectedBlock = null;
    isEditing = true;
  }

  function cancelEdit() {
    isEditing = false;
    descriptionPreview = false;
    saveError = '';
    selectedBlock = null;
  }

  async function saveLayout() {
    saving = true;
    saveError = '';
    try {
      const res = await fetch(`/api/nodes/${data.node.id}/layout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slots: gridSlots, description: editDescription.trim() || null })
      });
      const result = await res.json();
      if (!res.ok) { saveError = result.error || 'Failed to save layout'; saving = false; return; }
      const newDescription = editDescription.trim() || null;
      data.layout.components = gridSlots.filter((s): s is ComponentId => s !== null);
      data.layout.description = newDescription;
      data.layout.descriptionHtml = newDescription ? await marked.parse(newDescription) : null;
      isEditing = false;
    } catch { saveError = 'Something went wrong'; }
    saving = false;
  }

  // ── Drag handlers ───────────────────────────────────────────────────────────
  function handleDragStartPanel(e: DragEvent, component: ComponentId) {
    dragging = { type: 'panel', component };
    e.dataTransfer!.effectAllowed = 'move';
  }

  function handleDragStartSlot(e: DragEvent, index: number) {
    if (gridSlots[index] === null) { e.preventDefault(); return; }
    dragging = { type: 'slot', index };
    e.dataTransfer!.effectAllowed = 'move';
  }

  function handleDragOverSlot(e: DragEvent, index: number) {
    e.preventDefault();
    e.dataTransfer!.dropEffect = 'move';
    dragOverSlot = index;
    dragOverPanel = false;
  }

  function handleDragLeaveSlot(index: number) {
    if (dragOverSlot === index) dragOverSlot = null;
  }

  function handleDropSlot(index: number) {
    if (!dragging) return;
    const s = [...gridSlots];
    if (dragging.type === 'panel') {
      s[index] = dragging.component;
    } else {
      [s[index], s[dragging.index]] = [s[dragging.index], s[index]];
    }
    gridSlots = s;
    dragging = null;
    dragOverSlot = null;
  }

  function handleDragOverPanel(e: DragEvent) {
    if (dragging?.type !== 'slot') return;
    e.preventDefault();
    dragOverPanel = true;
    dragOverSlot = null;
  }

  function handleDropPanel() {
    if (dragging?.type === 'slot') {
      const s = [...gridSlots];
      s[dragging.index] = null;
      gridSlots = s;
    }
    dragging = null;
    dragOverPanel = false;
  }

  function handleDragEnd() {
    dragging = null;
    dragOverSlot = null;
    dragOverPanel = false;
  }

  // ── Tap handlers (mobile-friendly alternative to drag) ───────────────────────
  function handlePanelBlockTap(component: ComponentId) {
    selectedBlock = selectedBlock === component ? null : component;
  }

  function handleSlotTap(index: number) {
    if (selectedBlock !== null) {
      const s = [...gridSlots];
      s[index] = selectedBlock;
      gridSlots = s;
      selectedBlock = null;
    } else if (gridSlots[index] !== null) {
      selectedBlock = gridSlots[index];
      const s = [...gridSlots];
      s[index] = null;
      gridSlots = s;
    }
  }

  function removeFromSlot(index: number) {
    const s = [...gridSlots];
    s[index] = null;
    gridSlots = s;
  }

  function moveSlotUp(i: number) {
    if (i === 0) return;
    const s = [...gridSlots];
    [s[i], s[i - 1]] = [s[i - 1], s[i]];
    gridSlots = s;
  }

  function moveSlotDown(i: number) {
    if (i === gridSlots.length - 1) return;
    const s = [...gridSlots];
    [s[i], s[i + 1]] = [s[i + 1], s[i]];
    gridSlots = s;
  }

  function addBlockFromModal(component: ComponentId) {
    if (blockModalSlotIndex === null) return;
    const s = [...gridSlots];
    s[blockModalSlotIndex] = component;
    gridSlots = s;
    blockModalSlotIndex = null;
  }
</script>

<div class="max-w-[1200px] mx-auto my-2 px-4">

  <!-- Owner + Edit button row -->
  <div class="flex justify-center items-center mb-6 gap-4 flex-wrap">
    {#if data.owner}
      <a href="/user/{data.owner.id}" class="flex items-center gap-3 px-6 py-3 bg-bg-secondary rounded-xl border border-border no-underline hover:border-accent transition-colors w-full sm:w-auto sm:min-w-[300px]">
        <Avatar src={data.owner.profile_pic} fallback={data.owner.username ?? '?'} size="md" border />
        <div>
          <span class="text-text-secondary text-xs block">Owned by</span>
          <span class="text-accent font-medium">{data.owner.username}</span>
        </div>
      </a>
    {/if}

    {#if data.isOwner && !isEditing}
      <button
        onclick={enterEditMode}
        class="px-5 py-2.5 bg-bg-secondary border border-border rounded-lg text-text-secondary hover:text-text-primary hover:border-accent transition-all font-medium"
      >
        Edit Layout
      </button>
    {/if}

    {#if !data.owner}
      {#if data.isLoggedIn}
        <button
          onclick={() => showClaimModal = true}
          class="flex items-center gap-2 px-5 py-2.5 bg-bg-secondary border border-dashed border-border rounded-lg text-text-muted hover:text-accent hover:border-accent transition-all font-medium text-sm"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
          Is this your node?
        </button>
      {:else}
        <a
          href="/auth/discord"
          class="flex items-center gap-2 px-5 py-2.5 bg-bg-secondary border border-dashed border-border rounded-lg text-text-muted hover:text-accent hover:border-accent transition-all font-medium text-sm no-underline"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
          Is this your node?
        </a>
      {/if}
    {/if}
  </div>

  <!-- ── EDIT MODE ──────────────────────────────────────────────────────────── -->
  {#if isEditing}
    <div class="flex flex-col md:flex-row gap-4 items-start pb-20 md:pb-0">

      <!-- Grid canvas -->
      <div class="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3" style="grid-template-rows: repeat(auto-fill, minmax(220px, auto))">

        <!-- Cell 0: NodeInfo (always locked) -->
        <div class="bg-bg-secondary rounded-xl border border-border p-5 relative flex flex-col gap-3">
          <span class="absolute top-3 right-3 text-xs text-text-muted bg-bg-tertiary px-2 py-1 rounded-full border border-border select-none">Locked</span>
          <div class="flex items-center gap-3 pr-16">
            {#if data.node.device_image}
              <img src="/devices/{data.node.device_image}" alt={data.node.hw_model || 'Device'} class="w-10 h-10 flex-shrink-0" />
            {/if}
            <h2 class="text-base font-bold text-text-primary m-0 leading-tight truncate">
              {nodeName}
            </h2>
          </div>
          <div class="flex flex-col gap-1.5 text-xs">
            {#if data.node.short_id}<InfoRow label="Short ID" value={data.node.short_id} mono />{/if}
            {#if data.node.hw_model}<InfoRow label="Hardware" value={data.node.hw_model} />{/if}
          </div>
        </div>

        <!-- Cells 1-5: draggable slots -->
        {#each gridSlots as slot, i}
          {#if slot !== null}
            <!-- Occupied slot -->
            <div
              class="bg-bg-secondary rounded-xl border transition-all flex flex-col relative
                     {dragOverSlot === i ? 'border-accent bg-accent/5 scale-[1.01]' : selectedBlock !== null ? 'border-accent/50 cursor-pointer' : 'border-border'}
                     {dragging?.type === 'slot' && dragging.index === i ? 'opacity-40' : ''}"
              ondragover={(e) => handleDragOverSlot(e, i)}
              ondragleave={() => handleDragLeaveSlot(i)}
              ondrop={() => handleDropSlot(i)}
              onclick={() => { if (selectedBlock !== null) handleSlotTap(i); }}
              onkeydown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && selectedBlock !== null) handleSlotTap(i); }}
              ontouchend={(e) => { if (selectedBlock !== null) { e.preventDefault(); handleSlotTap(i); } }}
              role="group"
              aria-label="{COMPONENT_LABELS[slot]} slot"
            >
              <!-- Mobile slot header: up/down arrows + remove (hidden on md+) -->
              <div class="flex items-center gap-1 px-4 py-3 border-b border-border select-none md:hidden">
                <span class="flex-1 text-sm font-semibold text-text-primary">{COMPONENT_LABELS[slot]}</span>
                <button
                  onclick={() => moveSlotUp(i)}
                  disabled={i === 0}
                  class="p-1.5 rounded text-text-muted hover:text-text-primary disabled:opacity-30 transition-colors"
                  aria-label="Move up"
                >
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 15l7-7 7 7"/>
                  </svg>
                </button>
                <button
                  onclick={() => moveSlotDown(i)}
                  disabled={i === gridSlots.length - 1}
                  class="p-1.5 rounded text-text-muted hover:text-text-primary disabled:opacity-30 transition-colors"
                  aria-label="Move down"
                >
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/>
                  </svg>
                </button>
                <button
                  onclick={(e) => { e.stopPropagation(); removeFromSlot(i); }}
                  class="p-1.5 ml-1 rounded text-text-muted hover:text-error transition-colors"
                  aria-label="Remove"
                >
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                  </svg>
                </button>
              </div>

              <!-- Desktop slot header: drag handle + remove (hidden on mobile) -->
              <div class="hidden md:flex items-center gap-2 px-4 py-3 border-b border-border select-none"
                class:cursor-grab={selectedBlock === null}
                class:cursor-pointer={selectedBlock !== null}
                draggable="true"
                ondragstart={(e) => handleDragStartSlot(e, i)}
                ondragend={handleDragEnd}
                ontouchend={(e) => { e.stopPropagation(); e.preventDefault(); handleSlotTap(i); }}
                role="button"
                tabindex="0"
                onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleSlotTap(i); }}
              >
                <svg class="w-4 h-4 text-text-muted flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
                  <circle cx="9" cy="6" r="1.5"/><circle cx="15" cy="6" r="1.5"/>
                  <circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/>
                  <circle cx="9" cy="18" r="1.5"/><circle cx="15" cy="18" r="1.5"/>
                </svg>
                <span class="flex-1 text-sm font-semibold text-text-primary">{COMPONENT_LABELS[slot]}</span>
                <button
                  onclick={(e) => { e.stopPropagation(); removeFromSlot(i); }}
                  class="text-text-muted hover:text-error transition-colors p-0.5 rounded"
                  title="Remove from layout"
                  aria-label="Remove"
                >
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                  </svg>
                </button>
              </div>

              <!-- Slot body -->
              <div class="flex-1 p-4">
                {#if slot === 'telemetry'}
                  <TelemetryBlockPreview telemetry={data.telemetry} />
                {:else if slot === 'picture'}
                  <PictureBlockPreview pictures={nodePictures_} {uploading} {uploadError} onRemove={removePicture} onUpload={handleFileSelect} />
                {:else if slot === 'description'}
                  <DescriptionBlockEdit bind:description={editDescription} bind:descriptionPreview />
                {:else if slot === 'map'}
                  <MapBlockPreview position={data.position} />
                {/if}
              </div>
            </div>

          {:else}
            <!-- Mobile empty slot: tap to open block picker -->
            <button
              class="md:hidden w-full rounded-xl border-2 border-dashed border-border/40 flex flex-col items-center justify-center gap-2 py-8 hover:border-accent hover:bg-accent/5 transition-all"
              onclick={() => blockModalSlotIndex = i}
              aria-label="Add block to slot {i + 1}"
            >
              <svg class="w-6 h-6 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 4v16m8-8H4"/>
              </svg>
              <span class="text-text-muted text-xs">Add block</span>
            </button>

            <!-- Desktop empty slot: drag & drop zone -->
            <div
              class="hidden md:flex rounded-xl border-2 border-dashed flex-col items-center justify-center gap-2 transition-all min-h-[220px]
                     {dragOverSlot === i || selectedBlock !== null ? 'border-accent bg-accent/5' : 'border-border/40'}
                     {dragging || selectedBlock !== null ? 'cursor-copy' : ''}"
              ondragover={(e) => handleDragOverSlot(e, i)}
              ondragleave={() => handleDragLeaveSlot(i)}
              ondrop={() => handleDropSlot(i)}
              onclick={() => handleSlotTap(i)}
              onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleSlotTap(i); }}
              role="group"
              aria-label="Empty slot {i + 1}"
            >
              {#if (dragOverSlot === i && dragging) || selectedBlock !== null}
                <svg class="w-8 h-8 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
                </svg>
                <span class="text-accent text-sm font-medium">{selectedBlock !== null ? 'Tap to place' : 'Drop here'}</span>
              {:else}
                <svg class="w-8 h-8 text-border" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 4v16m8-8H4"/>
                </svg>
                <span class="text-text-muted text-sm">Empty slot</span>
              {/if}
            </div>
          {/if}
        {/each}
      </div>

      <!-- Right-side component panel (desktop only) -->
      <div
        class="hidden md:flex md:w-60 flex-shrink-0 bg-bg-secondary rounded-xl border transition-all p-4 md:sticky md:top-4 flex-col gap-4
               {dragOverPanel ? 'border-accent bg-accent/5' : 'border-border'}"
        ondragover={handleDragOverPanel}
        ondragleave={() => { dragOverPanel = false; }}
        ondrop={handleDropPanel}
        role="region"
        aria-label="Available blocks panel"
      >
        <div>
          <h3 class="text-text-primary font-semibold text-sm mb-1">Blocks</h3>
          <p class="text-text-muted text-xs hidden md:block">Drag onto the grid to place</p>
          <p class="text-text-muted text-xs md:hidden">Tap to select, then tap a slot</p>
        </div>

        <!-- Available components -->
        <div class="flex flex-col gap-2">
          {#if panelComponents.length === 0}
            <p class="text-text-muted text-xs text-center py-3 border border-dashed border-border/40 rounded-lg">
              All blocks placed
            </p>
          {:else}
            {#each panelComponents as component}
              <div
                class="flex items-center gap-3 px-3 py-3 bg-bg-tertiary rounded-lg border
                       hover:border-accent cursor-grab select-none transition-colors
                       {selectedBlock === component ? 'border-accent bg-accent/10' : 'border-border'}
                       {dragging?.type === 'panel' && dragging.component === component ? 'opacity-40' : ''}"
                draggable="true"
                ondragstart={(e) => handleDragStartPanel(e, component)}
                ondragend={handleDragEnd}
                onclick={() => handlePanelBlockTap(component)}
                onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') handlePanelBlockTap(component); }}
                ontouchend={(e) => { e.preventDefault(); handlePanelBlockTap(component); }}
                role="button"
                tabindex="0"
                aria-label="Drag or tap {COMPONENT_LABELS[component]} block"
              >
                <svg class="w-4 h-4 text-text-muted flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
                  <circle cx="9" cy="6" r="1.5"/><circle cx="15" cy="6" r="1.5"/>
                  <circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/>
                  <circle cx="9" cy="18" r="1.5"/><circle cx="15" cy="18" r="1.5"/>
                </svg>
                <span class="text-text-primary text-sm font-medium">{COMPONENT_LABELS[component]}</span>
                {#if selectedBlock === component}
                  <span class="ml-auto text-xs text-accent font-medium">Selected</span>
                {/if}
              </div>
            {/each}
          {/if}
        </div>

        <!-- Drop zone hint when dragging from grid -->
        {#if dragging?.type === 'slot'}
          <div class="border border-dashed rounded-lg p-3 text-center {dragOverPanel ? 'border-accent bg-accent/5' : 'border-border/40'}">
            <p class="text-text-muted text-xs">Drop here to remove</p>
          </div>
        {/if}

        <!-- Save / Cancel -->
        <div class="flex flex-col gap-2 mt-auto pt-2">
          {#if saveError}
            <p class="text-error text-xs text-center">{saveError}</p>
          {/if}
          <button
            onclick={saveLayout}
            disabled={saving}
            class="w-full py-2.5 bg-accent text-bg-primary rounded-lg font-semibold text-sm hover:bg-accent-hover disabled:opacity-50 transition-all"
          >
            {saving ? 'Saving…' : 'Save Layout'}
          </button>
          <button
            onclick={cancelEdit}
            disabled={saving}
            class="w-full py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary text-sm hover:bg-bg-hover transition-all"
          >
            Cancel
          </button>
        </div>
      </div>

    </div>

  <!-- ── VIEW MODE ──────────────────────────────────────────────────────────── -->
  {:else}
    {@const placed = (data.layout.components as (string | null)[]).filter((c): c is string => Boolean(c))}
    {@const total = 1 + placed.length}
    {@const gridCols = total === 1 ? 'grid-cols-1' : total === 2 ? 'grid-cols-1 md:grid-cols-2' : total === 3 ? 'grid-cols-1 md:grid-cols-3' : total === 4 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3'}
    <div class="grid {gridCols} gap-6 items-start">

      <!-- NodeInfo — always first -->
      <div class="bg-bg-secondary rounded-2xl border border-border p-4 md:p-10">
        <div class="flex items-center gap-4 md:gap-6 mb-6 md:mb-8">
          {#if data.node.device_image}
            <img
              src="/devices/{data.node.device_image}"
              alt={data.node.hw_model || 'Device'}
              title={data.node.hw_model || 'Unknown device'}
              class="w-16 h-16 flex-shrink-0"
            />
          {/if}
          <div>
            <h1 class="text-3xl font-bold text-text-primary m-0">
              {nodeName}
            </h1>
            {#if data.node.short_name && data.node.long_name}
              <p class="text-text-secondary mt-1">{data.node.short_name}</p>
            {/if}
          </div>
        </div>
        <div class="flex flex-col gap-2">
          {#if data.node.short_id}<InfoRow label="Short ID" value={data.node.short_id} mono />{/if}
          {#if data.node.long_id}<InfoRow label="Long ID" value={data.node.long_id} mono />{/if}
          {#if data.node.hw_model}<InfoRow label="Hardware" value={data.node.hw_model} />{/if}
          {#if data.node.hop_start}<InfoRow label="Configured Max Hops" value={String(data.node.hop_start)} />{/if}
          {#if data.node.role}
            <InfoRow label="Role" value={String(data.node.role)} />
          {/if}
          <InfoRow label="Messageable" value={data.node.is_unmessagable ? 'No' : 'Yes'} />
          {#if data.heardBy && data.heardBy.length > 0}
            {@const fmtAgo = (t: number) => { const m = Math.round((Date.now() / 1000 - t) / 60); return m < 60 ? `(${m}m)` : `(${Math.round(m / 60)}h)`; }}
            <div class="flex justify-between items-start gap-2 py-1">
              <span class="text-text-secondary text-sm flex-shrink-0">Heard by</span>
              <div class="flex flex-col items-end gap-1 min-w-0">
                {#each data.heardBy as hearer}
                  <div class="flex items-center gap-1.5 flex-wrap justify-end">
                    <a href="/node/{hearer.id}" class="text-accent text-sm font-mono hover:underline">
                      {hearer.shortName ?? hearer.id}
                    </a>
                    <span class="text-text-muted text-xs">{fmtAgo(hearer.rxTime)}</span>
                    {#if hearer.viaMqtt}
                      <span class="text-xs bg-accent/20 text-accent px-1.5 py-0.5 rounded">MQTT</span>
                    {/if}
                    {#if hearer.packetType}
                      <span class="text-xs text-text-muted px-1.5 py-0.5 rounded bg-bg-tertiary border border-border font-mono">{hearer.packetType}</span>
                    {/if}
                  </div>
                {/each}
              </div>
            </div>
          {/if}
        </div>
      </div>

      <!-- Placed components in slot order, no gaps -->
      {#each placed as componentId}
        {#if componentId === 'telemetry' && data.telemetry}
          <TelemetryBlock telemetry={data.telemetry} lastContacted={data.node.last_contacted} nodeId={data.node.id} />
        {:else if componentId === 'picture' && nodePictures_.length > 0}
          <PictureBlock pictures={nodePictures_} />
        {:else if componentId === 'description' && data.layout.descriptionHtml}
          <DescriptionBlock descriptionHtml={data.layout.descriptionHtml} />
        {:else if componentId === 'map'}
          <MapBlock position={data.position} />
        {/if}
      {/each}

    </div>
  {/if}

</div>

<!-- Mobile sticky save/cancel bar (only visible in edit mode on small screens) -->
{#if isEditing}
  <div class="fixed bottom-0 left-0 right-0 flex gap-2 p-3 bg-bg-secondary border-t border-border md:hidden z-50">
    {#if saveError}
      <p class="absolute -top-7 left-0 right-0 text-center text-error text-xs px-3 bg-bg-secondary py-1 border-t border-border">{saveError}</p>
    {/if}
    <button
      onclick={cancelEdit}
      disabled={saving}
      class="flex-1 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary text-sm hover:bg-bg-hover transition-all disabled:opacity-50"
    >
      Cancel
    </button>
    <button
      onclick={saveLayout}
      disabled={saving}
      class="flex-1 py-2.5 bg-accent text-bg-primary rounded-lg font-semibold text-sm hover:bg-accent-hover disabled:opacity-50 transition-all"
    >
      {saving ? 'Saving…' : 'Save Layout'}
    </button>
  </div>
{/if}

<!-- Mobile block-picker bottom sheet (edit mode only) -->
{#if blockModalSlotIndex !== null}
  <div
    class="fixed inset-0 bg-black/60 z-50 flex items-end md:hidden"
    onclick={() => blockModalSlotIndex = null}
    role="dialog"
    aria-modal="true"
    aria-label="Pick a block"
  >
    <div
      class="w-full bg-bg-secondary rounded-t-2xl border-t border-border p-5 pb-8"
      onclick={(e) => e.stopPropagation()}
      role="document"
    >
      <div class="w-10 h-1 bg-border rounded-full mx-auto mb-5"></div>
      <h3 class="text-text-primary font-semibold text-base mb-4">Add block</h3>

      {#if panelComponents.length === 0}
        <p class="text-text-muted text-sm text-center py-6">All blocks are already placed</p>
      {:else}
        <div class="flex flex-col gap-2 mb-4">
          {#each panelComponents as component}
            <button
              onclick={() => addBlockFromModal(component)}
              class="w-full px-4 py-3.5 bg-bg-tertiary border border-border rounded-xl text-text-primary text-sm font-medium text-left hover:border-accent hover:bg-bg-hover transition-all"
            >
              {COMPONENT_LABELS[component]}
            </button>
          {/each}
        </div>
      {/if}

      <button
        onclick={() => blockModalSlotIndex = null}
        class="w-full py-3 bg-bg-tertiary border border-border rounded-xl text-text-secondary text-sm"
      >
        Cancel
      </button>
    </div>
  </div>
{/if}

<ClaimNodeModal
  open={showClaimModal}
  nodeId={data.node.id}
  {nodeName}
  onClose={() => showClaimModal = false}
  onSuccess={() => location.reload()}
/>
