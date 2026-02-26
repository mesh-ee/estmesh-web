<script lang="ts">
	import type { Snippet } from 'svelte';

	let { open, title, onClose, children }: {
		open: boolean;
		title: string;
		onClose: () => void;
		children: Snippet;
	} = $props();
</script>

{#if open}
	<div
		class="fixed inset-0 bg-black/80 flex items-center justify-center z-[1000] backdrop-blur-sm p-4"
		onclick={onClose}
		onkeydown={(e) => { if (e.key === 'Escape') onClose(); }}
		role="dialog"
		aria-modal="true"
		tabindex="-1"
	>
		<!-- svelte-ignore a11y_no_noninteractive_element_interactions a11y_click_events_have_key_events -->
		<div
			class="bg-bg-secondary rounded-2xl border border-border w-[90%] max-w-[500px] max-h-[80vh] overflow-hidden flex flex-col"
			onclick={(e) => e.stopPropagation()}
			role="document"
		>
			<div class="flex justify-between items-center px-6 py-5 border-b border-border">
				<h2 class="m-0 text-xl text-text-primary">{title}</h2>
				<button
					class="bg-transparent border-none text-2xl cursor-pointer text-text-secondary hover:text-text-primary transition-colors"
					onclick={onClose}
					aria-label="Close"
				>
					&times;
				</button>
			</div>

			{@render children()}
		</div>
	</div>
{/if}
