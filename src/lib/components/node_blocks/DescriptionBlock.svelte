<script lang="ts">
	let { descriptionHtml }: {
		descriptionHtml: string;
	} = $props();
</script>

<div class="bg-bg-secondary rounded-2xl border border-border p-4 md:p-10">
	<h2 class="text-xl font-bold text-text-primary mb-4">About this Node</h2>
	<div class="prose prose-invert max-w-none text-text-secondary
		[&_h1]:text-text-primary [&_h2]:text-text-primary [&_h3]:text-text-primary
		[&_a]:text-accent [&_a]:no-underline hover:[&_a]:underline
		[&_code]:bg-bg-tertiary [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-sm [&_code]:font-mono
		[&_pre]:bg-bg-tertiary [&_pre]:p-4 [&_pre]:rounded-lg [&_pre]:overflow-x-auto
		[&_blockquote]:border-l-4 [&_blockquote]:border-accent [&_blockquote]:pl-4 [&_blockquote]:text-text-muted
		[&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6
		[&_li]:mb-1 [&_p]:mb-3 [&_hr]:border-border">
		{@html descriptionHtml}
	</div>
</div>
