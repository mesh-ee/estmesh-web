<script lang="ts">
	import TelemetryItem from '$lib/components/TelemetryItem.svelte';
	import { formatUptime } from '$lib/utils/time';

	let { telemetry }: {
		telemetry: {
			battery: number | null;
			voltage: number | null;
			uptime: string | null;
		} | null;
	} = $props();
</script>

{#if telemetry}
	<div class="grid grid-cols-2 gap-2">
		{#if telemetry.battery !== null}
			<TelemetryItem label="Battery" value="{telemetry.battery}%" compact />
		{/if}
		{#if telemetry.voltage !== null}
			<TelemetryItem label="Voltage" value="{telemetry.voltage}V" compact />
		{/if}
		{#if telemetry.uptime}
			<div class="col-span-2">
				<TelemetryItem label="Uptime" value={formatUptime(telemetry.uptime)} compact />
			</div>
		{/if}
	</div>
{:else}
	<p class="text-text-muted text-sm text-center mt-4">No telemetry data yet</p>
{/if}
