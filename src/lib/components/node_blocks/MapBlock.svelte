<script lang="ts">
	import NodeMap from '$lib/components/NodeMap.svelte';

	let { position }: {
		position: {
			latitude: number | null;
			longitude: number | null;
			altitude: number | null;
			satsInView: number | null;
			timestamp: string | null;
		} | null;
	} = $props();
</script>

<div class="bg-bg-secondary rounded-2xl border border-border p-6">
	<h2 class="text-xl font-bold text-text-primary mb-4">Location</h2>
	{#if position?.latitude !== null && position?.longitude !== null && position?.latitude !== undefined && position?.longitude !== undefined}
		<div class="h-[300px]">
			<NodeMap
				latitude={position.latitude}
				longitude={position.longitude}
				altitude={position.altitude}
				satsInView={position.satsInView}
				timestamp={position.timestamp}
			/>
		</div>
		<div class="flex flex-wrap gap-4 mt-3 text-sm text-text-secondary">
			<span>{position.latitude.toFixed(6)}, {position.longitude.toFixed(6)}</span>
			{#if position.altitude !== null}
				<span>Alt: {position.altitude} m</span>
			{/if}
			{#if position.satsInView !== null}
				<span>Sats: {position.satsInView}</span>
			{/if}
		</div>
	{:else}
		<div class="flex flex-col items-center justify-center gap-3 py-12 text-text-muted">
			<svg class="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
				<path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/>
				<path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/>
			</svg>
			<p>No position data available</p>
		</div>
	{/if}
</div>
