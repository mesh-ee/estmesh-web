<script lang="ts">
	import { tweened } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';

	let { value, decimals = 0, duration = 1200 }: {
		value: number;
		decimals?: number;
		duration?: number;
	} = $props();

	const display = tweened(0, { easing: cubicOut });

	$effect(() => {
		display.set(value, { duration });
	});
</script>

{$display.toFixed(decimals)}
