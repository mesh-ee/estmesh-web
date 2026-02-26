<script lang="ts">
	import Modal from './Modal.svelte';

	let { open, onClose, onSuccess, ownedNodes }: {
		open: boolean;
		onClose: () => void;
		onSuccess: () => void;
		ownedNodes: Array<{ id: string; longName: string }>;
	} = $props();

	let selectedNodeId = $state('');
	let reason = $state('');
	let city = $state('');
	let nearbyNodes = $state('');
	let submitting = $state(false);
	let error = $state('');
	let success = $state(false);

	$effect(() => {
		if (open) {
			selectedNodeId = '';
			reason = '';
			city = '';
			nearbyNodes = '';
			error = '';
			success = false;
		}
	});

	async function handleSubmit() {
		if (!selectedNodeId || !reason.trim() || !city.trim() || !nearbyNodes) {
			error = 'All fields are required';
			return;
		}

		submitting = true;
		error = '';

		try {
			const res = await fetch('/api/mqtt-request', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					nodeId: selectedNodeId,
					reason: reason.trim(),
					city: city.trim(),
					nearbyNodes: parseInt(nearbyNodes, 10)
				})
			});
			const result = await res.json();

			if (!res.ok) {
				error = result.error || 'Failed to submit request';
				submitting = false;
				return;
			}

			success = true;
		} catch {
			error = 'Something went wrong';
		}
		submitting = false;
	}

	function handleDone() {
		onSuccess();
		onClose();
	}
</script>

<Modal {open} title="MQTT Access Request" {onClose}>
	<div class="px-6 py-5 flex flex-col gap-4 overflow-y-auto">
		{#if success}
			<div class="flex flex-col items-center gap-4 text-center py-4">
				<div class="w-14 h-14 rounded-full bg-green-400/10 flex items-center justify-center">
					<svg class="w-7 h-7 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
					</svg>
				</div>
				<h3 class="text-lg font-bold text-text-primary m-0">Request Submitted!</h3>
				<p class="text-text-secondary text-sm m-0">Your MQTT access request has been submitted for review.</p>
				<button
					onclick={handleDone}
					class="w-full py-2.5 bg-accent text-bg-primary rounded-lg font-semibold hover:bg-accent-hover transition-colors"
				>Done</button>
			</div>
		{:else}
			<div class="flex flex-col gap-1.5">
				<label for="mqtt-node" class="text-text-secondary text-sm font-medium">Node</label>
				<select
					id="mqtt-node"
					bind:value={selectedNodeId}
					class="bg-bg-tertiary border border-border rounded-lg px-4 py-2.5 text-text-primary text-sm focus:outline-none focus:border-accent transition-colors"
				>
					<option value="" disabled>Select a node...</option>
					{#each ownedNodes as node}
						<option value={node.id}>{node.longName || `Node ${node.id}`}</option>
					{/each}
				</select>
			</div>

			<div class="flex flex-col gap-1.5">
				<label for="mqtt-reason" class="text-text-secondary text-sm font-medium">Why is MQTT needed for this node?</label>
				<textarea
					id="mqtt-reason"
					bind:value={reason}
					rows="3"
					placeholder="Describe why you need MQTT access..."
					class="bg-bg-tertiary border border-border rounded-lg px-4 py-2.5 text-text-primary text-sm placeholder:text-text-muted focus:outline-none focus:border-accent transition-colors resize-none"
				></textarea>
			</div>

			<div class="flex flex-col gap-1.5">
				<label for="mqtt-city" class="text-text-secondary text-sm font-medium">Where do you live? (City)</label>
				<input
					id="mqtt-city"
					type="text"
					bind:value={city}
					placeholder="e.g. Tallinn"
					class="bg-bg-tertiary border border-border rounded-lg px-4 py-2.5 text-text-primary text-sm placeholder:text-text-muted focus:outline-none focus:border-accent transition-colors"
				/>
			</div>

			<div class="flex flex-col gap-1.5">
				<label for="mqtt-nearby" class="text-text-secondary text-sm font-medium">How many LoRa nodes near you?</label>
				<input
					id="mqtt-nearby"
					type="number"
					min="0"
					bind:value={nearbyNodes}
					placeholder="0"
					class="bg-bg-tertiary border border-border rounded-lg px-4 py-2.5 text-text-primary text-sm placeholder:text-text-muted focus:outline-none focus:border-accent transition-colors"
				/>
			</div>

			{#if error}
				<p class="text-red-400 text-sm text-center m-0">{error}</p>
			{/if}

			<div class="flex flex-col gap-2 pt-2">
				<button
					onclick={handleSubmit}
					disabled={submitting}
					class="w-full py-2.5 bg-accent text-bg-primary rounded-lg font-semibold hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
				>
					{submitting ? 'Submitting…' : 'Submit Request'}
				</button>
				<button
					onclick={onClose}
					disabled={submitting}
					class="w-full py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary text-sm hover:bg-bg-hover transition-all"
				>
					Cancel
				</button>
			</div>
		{/if}
	</div>
</Modal>
