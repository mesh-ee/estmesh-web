<script lang="ts">
	import type { Snippet } from 'svelte';

	let { label, subtitle, icon, children, onclick }: {
		label: string;
		subtitle: string;
		icon: Snippet;
		children: Snippet;
		onclick?: () => void;
	} = $props();
</script>

<button
	type="button"
	{onclick}
	class="bg-bg-secondary border border-border rounded-2xl px-4 py-4 sm:px-6 sm:py-5 flex flex-col gap-2 text-left transition-all {onclick ? 'cursor-pointer hover:bg-bg-hover hover:border-accent group' : 'cursor-default'}"
>
	<div class="flex items-center gap-2 text-text-muted text-xs uppercase tracking-wider font-medium">
		{@render icon()}
		{label}
		{#if onclick}
			<svg class="w-3.5 h-3.5 ml-auto text-text-muted group-hover:text-accent transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
				<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
			</svg>
		{/if}
	</div>
	{@render children()}
	<span class="text-text-muted text-xs">{subtitle}</span>
</button>
