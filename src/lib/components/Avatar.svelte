<script lang="ts">
	type Size = 'sm' | 'md' | 'lg' | 'xl';

	let { src, fallback, size = 'sm', border = false }: {
		src: string | null;
		fallback: string;
		size?: Size;
		border?: boolean;
	} = $props();

	const sizeClasses: Record<Size, string> = {
		sm: 'w-8 h-8 text-sm',
		md: 'w-10 h-10 text-base',
		lg: 'w-[100px] h-[100px] text-4xl',
		xl: 'w-[120px] h-[120px] text-5xl'
	};

	const borderClass = $derived(border ? 'border-[3px] border-accent' : '');
</script>

{#if src}
	<img
		{src}
		alt=""
		class="rounded-full object-cover {sizeClasses[size]} {borderClass}"
	/>
{:else}
	<div class="rounded-full bg-accent text-bg-primary font-semibold flex items-center justify-center flex-shrink-0 {sizeClasses[size]} {borderClass}">
		{fallback.charAt(0).toUpperCase()}
	</div>
{/if}
