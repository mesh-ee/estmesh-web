<script lang="ts">
	let { pictures }: {
		pictures: Array<{ id: number; url: string }>;
	} = $props();

	let currentIndex = $state(0);

	function prev() {
		currentIndex = (currentIndex - 1 + pictures.length) % pictures.length;
	}

	function next() {
		currentIndex = (currentIndex + 1) % pictures.length;
	}
</script>

<div class="bg-bg-secondary rounded-2xl border border-border p-4 md:p-10">
	<h2 class="text-xl font-bold text-text-primary mb-4">Node Pictures</h2>
	<div class="relative">
		<img src={pictures[currentIndex].url} alt="Node showcase" class="w-full max-h-[400px] object-contain rounded-lg" />

		{#if pictures.length > 1}
			<button
				onclick={prev}
				class="absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 bg-black/50 hover:bg-black/70 text-white rounded-full flex items-center justify-center transition-colors"
				aria-label="Previous picture"
			>
				<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/>
				</svg>
			</button>
			<button
				onclick={next}
				class="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 bg-black/50 hover:bg-black/70 text-white rounded-full flex items-center justify-center transition-colors"
				aria-label="Next picture"
			>
				<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/>
				</svg>
			</button>

			<div class="flex justify-center gap-1.5 mt-3">
				{#each pictures as _, i}
					<button
						onclick={() => currentIndex = i}
						class="w-6 h-6 rounded-full transition-colors flex items-center justify-center"
						aria-label="Go to picture {i + 1}"
					><span class="w-2 h-2 rounded-full {i === currentIndex ? 'bg-accent' : 'bg-border'}"></span></button>
				{/each}
			</div>
		{/if}
	</div>
</div>
