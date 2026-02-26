<script lang="ts">
	let { pictures, uploading = false, uploadError = '', onRemove, onUpload }: {
		pictures: Array<{ id: number; url: string }>;
		uploading?: boolean;
		uploadError?: string;
		onRemove?: (pictureId: number) => void;
		onUpload?: (event: Event) => void;
	} = $props();

	const inputId = `picture-upload-${Math.random().toString(36).slice(2)}`;
</script>

<div class="flex flex-col gap-2">
	{#if pictures.length > 0}
		<div class="flex gap-2 flex-wrap">
			{#each pictures as pic}
				<div class="relative group">
					<img src={pic.url} alt="Node" class="w-20 h-20 object-cover rounded-lg" />
					{#if onRemove}
						<button
							onclick={() => onRemove(pic.id)}
							class="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity text-xs leading-none"
							title="Remove picture"
						>
							&times;
						</button>
					{/if}
				</div>
			{/each}
		</div>
	{:else}
		<div class="flex flex-col items-center justify-center gap-2 text-text-muted py-2">
			<svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
				<path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>
			</svg>
			<span class="text-xs">No pictures yet</span>
		</div>
	{/if}

	{#if onUpload}
		<p class="text-text-muted text-xs text-center md:hidden">Picture upload may not work on all mobile devices</p>
	{/if}

	{#if onUpload && pictures.length < 3}
		<input
			id={inputId}
			type="file"
			accept="image/jpeg,image/png,image/gif,image/webp"
			onchange={onUpload}
			class="hidden"
			disabled={uploading}
		/>
		{#if uploadError}
			<p class="text-red-400 text-xs m-0">{uploadError}</p>
		{/if}
		<label
			for={inputId}
			class="w-full py-1.5 text-xs bg-bg-tertiary border border-border rounded-lg text-text-secondary hover:text-text-primary hover:border-accent transition-all text-center cursor-pointer
			       {uploading ? 'opacity-50 pointer-events-none' : ''}"
		>
			{uploading ? 'Uploading…' : `Add Picture (${pictures.length}/3)`}
		</label>
	{:else if pictures.length >= 3}
		<span class="text-text-muted text-xs text-center">3/3 pictures</span>
	{/if}
</div>
