<script lang="ts">
	import { timeAgo } from '$lib/utils/time';

	let { node, timestamp = null, meta = null, onRemove = null, accentBorder = false }: {
		node: {
			id: number;
			long_name?: string | null;
			short_name?: string | null;
			device_image?: string | null;
			hw_model?: string | null;
			role?: string | null;
			owned?: boolean;
			owner_id?: number | null;
			owner_name?: string | null;
			heard_by?: Array<{ id: number; shortName: string | null; rxTime: number; viaMqtt: boolean; packetType?: string | null }> | null;
		};
		timestamp?: string | null;
		meta?: string | null;
		onRemove?: (() => void) | null;
		accentBorder?: boolean;
	} = $props();

	const displayName = $derived(node.long_name || node.short_name || `Node ${node.id}`);

	function formatMinsAgo(rxTime: number): string {
		const mins = Math.round((Date.now() / 1000 - rxTime) / 60);
		if (mins < 60) return `(${mins}m)`;
		return `(${Math.round(mins / 60)}h)`;
	}
</script>

<a
	href="/node/{node.id}"
	class="flex items-center gap-3 py-3 px-4 rounded-lg no-underline transition-all border
		{accentBorder
			? 'bg-accent-muted border-accent hover:bg-accent/20'
			: 'bg-bg-tertiary border-transparent hover:bg-bg-hover hover:border-accent'}"
>
	{#if node.device_image}
		<img
			src="/devices/{node.device_image}"
			alt={node.hw_model || 'Device'}
			title={node.hw_model || 'Unknown device'}
			class="w-8 h-8 flex-shrink-0"
			onerror={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')}
		/>
	{/if}

	<div class="flex-1 min-w-0">
		<div class="flex items-center gap-2">
			<span class="font-medium truncate {accentBorder ? 'text-accent' : 'text-text-primary'}">
				{displayName}
			</span>
			{#if node.owned}
				<svg class="w-4 h-4 text-accent flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-label="Claimed" role="img">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
				</svg>
				{#if node.owner_name && node.owner_id}
					<span
						role="link"
						tabindex="0"
						class="text-xs text-accent hover:underline flex-shrink-0 cursor-pointer"
						onclick={(e) => { e.preventDefault(); e.stopPropagation(); window.location.href = `/user/${node.owner_id}`; }}
						onkeydown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); window.location.href = `/user/${node.owner_id}`; } }}
					>{node.owner_name}</span>
				{/if}
			{/if}
			{#if node.role}
				<span class="text-xs bg-accent/20 text-accent px-1.5 py-0.5 rounded flex-shrink-0">{#if node.role == "12"}CLIENT_BASE {:else}{node.role}{/if}</span>
			{/if}
		</div>
		{#if meta}
			<span class="text-text-muted text-sm">{meta}</span>
		{:else if node.short_name && node.long_name}
			<span class="text-text-secondary text-sm">{node.short_name}</span>
		{/if}
		{#if node.heard_by && node.heard_by.length > 0}
			<div class="flex flex-col gap-0.5 mt-0.5">
				{#each node.heard_by as hearer}
					<div class="flex items-center gap-1.5 flex-wrap">
						<a href="/node/{hearer.id}" class="text-text-muted text-xs hover:text-accent transition-colors" onclick={(e) => e.stopPropagation()}>
							via {hearer.shortName ?? hearer.id}
						</a>
						<span class="text-text-muted text-xs">{formatMinsAgo(hearer.rxTime)}</span>
						{#if hearer.viaMqtt}
							<span class="text-xs bg-accent/20 text-accent px-1.5 py-0.5 rounded">MQTT</span>
						{/if}
						{#if hearer.packetType}
							<span class="text-xs text-text-muted px-1.5 py-0.5 rounded bg-bg-tertiary border border-border font-mono">{hearer.packetType}</span>
						{/if}
					</div>
				{/each}
			</div>
		{/if}
	</div>

	{#if timestamp}
		<span class="text-text-muted text-xs flex-shrink-0" title={timestamp}>
			{timeAgo(timestamp)}
		</span>
	{/if}

	{#if onRemove}
		<button
			class="bg-transparent border-none text-error text-xl cursor-pointer px-1 leading-none opacity-70 hover:opacity-100 transition-opacity"
			onclick={(e) => { e.preventDefault(); onRemove!(); }}
		>
			&times;
		</button>
	{/if}
</a>
