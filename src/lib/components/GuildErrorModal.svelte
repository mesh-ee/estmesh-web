<script lang="ts">
	let { open, inviteUrl, onDismiss }: {
		open: boolean;
		inviteUrl: string;
		onDismiss: () => void;
	} = $props();
</script>

{#if open}
	<div
		class="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
		role="dialog"
		aria-modal="true"
		aria-labelledby="guild-error-title"
	>
		<div class="bg-bg-secondary border border-border rounded-2xl w-full max-w-md p-8 flex flex-col gap-5 shadow-xl">
			<div class="flex items-center gap-3">
				<svg class="w-8 h-8 text-[#5865F2] flex-shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
					<path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057c.002.022.015.043.03.056a19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/>
				</svg>
				<h2 id="guild-error-title" class="text-xl font-bold text-text-primary m-0">Members Only</h2>
			</div>

			<p class="text-text-secondary leading-relaxed m-0">
				You must be a member of the EstMesh Discord server to log in.
				Join the server below and then try signing in again.
			</p>

			<div class="flex flex-col gap-3">
				<a
					href={inviteUrl}
					target="_blank"
					rel="noopener noreferrer"
					class="inline-flex items-center justify-center gap-2 bg-[#5865F2] hover:bg-[#4752c4] text-white font-semibold py-3 px-6 rounded-lg transition-colors"
				>
					Join the Discord Server
				</a>
				<button
					onclick={onDismiss}
					class="text-text-muted hover:text-text-secondary text-sm transition-colors bg-transparent border-none cursor-pointer py-1"
				>
					Dismiss
				</button>
			</div>
		</div>
	</div>
{/if}
