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

{#if position?.latitude !== null && position?.longitude !== null && position?.latitude !== undefined && position?.longitude !== undefined}
	<div class="h-[160px]">
		<NodeMap
			latitude={position.latitude}
			longitude={position.longitude}
			altitude={position.altitude}
			satsInView={position.satsInView}
			timestamp={position.timestamp}
		/>
	</div>
{:else}
	<div class="flex flex-col items-center justify-center gap-2 text-text-muted py-4">
		<svg class="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
			<path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/>
			<path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/>
		</svg>
		<span class="text-xs">No position data</span>
	</div>
{/if}
