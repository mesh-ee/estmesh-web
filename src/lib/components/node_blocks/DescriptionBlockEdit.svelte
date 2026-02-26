<script lang="ts">
	import { marked } from 'marked';

	let { description = $bindable(), descriptionPreview = $bindable() }: {
		description: string;
		descriptionPreview: boolean;
	} = $props();
</script>

<div class="flex gap-1 mb-2">
	<button
		onclick={() => descriptionPreview = false}
		class="text-xs px-2.5 py-1 rounded transition-colors
			{!descriptionPreview ? 'bg-accent text-bg-primary font-semibold' : 'text-text-muted hover:text-text-primary'}"
	>Edit</button>
	<button
		onclick={() => descriptionPreview = true}
		class="text-xs px-2.5 py-1 rounded transition-colors
			{descriptionPreview ? 'bg-accent text-bg-primary font-semibold' : 'text-text-muted hover:text-text-primary'}"
	>Preview</button>
</div>
{#if descriptionPreview}
	{#if description.trim()}
		<div class="prose prose-invert max-w-none text-text-secondary text-sm min-h-[100px]
			[&_h1]:text-text-primary [&_h1]:text-base [&_h2]:text-text-primary [&_h2]:text-sm [&_h3]:text-text-primary
			[&_a]:text-accent [&_code]:bg-bg-primary [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-xs [&_code]:font-mono
			[&_pre]:bg-bg-primary [&_pre]:p-3 [&_pre]:rounded [&_pre]:overflow-x-auto [&_pre]:text-xs
			[&_blockquote]:border-l-2 [&_blockquote]:border-accent [&_blockquote]:pl-3 [&_blockquote]:text-text-muted
			[&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:mb-0.5 [&_p]:mb-2">
			{@html marked.parse(description)}
		</div>
	{:else}
		<p class="text-text-muted text-sm italic">Nothing to preview yet.</p>
	{/if}
{:else}
	<textarea
		bind:value={description}
		placeholder="Write a description… Markdown is supported."
		maxlength="1000"
		rows="5"
		class="w-full bg-bg-tertiary border border-border rounded-lg px-3 py-2 text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent transition-colors resize-none text-sm"
	></textarea>
	<span class="text-text-muted text-xs mt-1 block text-right">Markdown support</span>
	<span class="text-text-muted text-xs mt-1 block text-right">{description.length}/1000</span>
{/if}
