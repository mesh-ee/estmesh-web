<script lang="ts">
	import TelemetryItem from '$lib/components/TelemetryItem.svelte';
	import TelemetryChart from '$lib/components/TelemetryChart.svelte';
	import { formatDate, formatUptime, timeAgo } from '$lib/utils/time';

	let { telemetry, lastContacted, nodeId }: {
		telemetry: {
			battery: number | null;
			voltage: number | null;
			uptime: string | null;
			channel_util: number | null;
			air_util_tx: number | null;
			temperature: number | null;
			humidity: number | null;
			pressure: number | null;
		};
		lastContacted: string | null;
		nodeId: number;
	} = $props();

	let selectedMetric = $state<{ key: string; label: string; unit: string } | null>(null);

	function showChart(key: string, label: string, unit: string) {
		selectedMetric = { key, label, unit };
	}
</script>

<div class="bg-bg-secondary rounded-2xl border border-border p-4 md:p-10">
	<div class="flex justify-between items-center mb-6 flex-wrap gap-2">
		<h2 class="text-xl font-bold text-text-primary m-0">Telemetry</h2>
		{#if lastContacted}
			<span class="text-text-secondary text-sm" title={formatDate(lastContacted)}>
				Last contacted {timeAgo(lastContacted)}
			</span>
		{/if}
	</div>
	<div class="grid grid-cols-2 gap-4">
		{#if telemetry.battery !== null}
			<TelemetryItem label="Battery" value="{telemetry.battery}%" onclick={() => showChart('battery', 'Battery', '%')} />
		{/if}
		{#if telemetry.voltage !== null}
			<TelemetryItem label="Voltage" value="{telemetry.voltage}V" onclick={() => showChart('voltage', 'Voltage', 'V')} />
		{/if}
		{#if telemetry.uptime}
			<TelemetryItem label="Uptime" value={formatUptime(telemetry.uptime)} />
		{/if}
		{#if telemetry.channel_util !== null}
			<TelemetryItem label="Channel Util" value="{telemetry.channel_util}%" onclick={() => showChart('channel_util', 'Channel Util', '%')} />
		{/if}
		{#if telemetry.air_util_tx !== null}
			<TelemetryItem label="Air Util TX" value="{telemetry.air_util_tx}%" onclick={() => showChart('air_util_tx', 'Air Util TX', '%')} />
		{/if}
		{#if telemetry.temperature !== null}
			<TelemetryItem label="Temperature" value="{telemetry.temperature.toFixed(1)}°C" onclick={() => showChart('temperature', 'Temperature', '°C')} />
		{/if}
		{#if telemetry.humidity !== null}
			<TelemetryItem label="Humidity" value="{telemetry.humidity.toFixed(1)}%" onclick={() => showChart('humidity', 'Humidity', '%')} />
		{/if}
		{#if telemetry.pressure !== null}
			<TelemetryItem label="Pressure" value="{telemetry.pressure.toFixed(1)} hPa" onclick={() => showChart('pressure', 'Pressure', ' hPa')} />
		{/if}
	</div>
</div>

{#if selectedMetric}
	<TelemetryChart
		fetchUrl={`/api/nodes/${nodeId}/telemetry?metric=${selectedMetric.key}`}
		label={selectedMetric.label}
		unit={selectedMetric.unit}
		onClose={() => { selectedMetric = null; }}
	/>
{/if}
