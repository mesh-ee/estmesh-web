<script lang="ts">
	let { label, value, compact = false, onclick }: {
		label: string;
		value: string;
		compact?: boolean;
		onclick?: () => void;
	} = $props();
</script>

{#if compact}
	<div class="bg-bg-tertiary rounded-lg px-3 py-2">
		<span class="text-text-muted text-xs block">{label}</span>
		<span class="text-text-primary font-semibold">{value}</span>
	</div>
{:else}
	<button
		type="button"
		{onclick}
		class="py-3 px-4 bg-bg-tertiary rounded-lg text-left w-full group transition-all {onclick ? 'cursor-pointer hover:bg-bg-hover hover:border-accent border border-transparent' : 'border border-transparent cursor-default'}"
	>
		<span class="text-text-secondary text-xs uppercase tracking-wide block mb-1">{label}</span>
		<span class="flex items-center justify-between">
			<span class="text-text-primary font-medium text-lg">{value}</span>
			{#if onclick}
				<svg class="w-4 h-4 text-text-muted group-hover:text-accent transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
				</svg>
			{/if}
		</span>
	</button>
{/if}
