<script lang="ts">
	let { label, value, mono = false }: {
		label: string;
		value: string;
		mono?: boolean;
	} = $props();
</script>

<div class="flex justify-between items-center py-3 px-4 bg-bg-tertiary rounded-lg gap-4 min-w-0">
	<span class="text-text-secondary text-sm uppercase tracking-wide flex-shrink-0">{label}</span>
	<span class="text-text-primary font-medium truncate min-w-0 {mono ? 'font-mono text-sm' : ''}">{value}</span>
</div>
