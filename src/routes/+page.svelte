<script lang="ts">
  import NodeCard from "$lib/components/NodeCard.svelte";
  import MessageCard from "$lib/components/MessageCard.svelte";
  import StatCard from "$lib/components/StatCard.svelte";
  import CountUp from "$lib/components/CountUp.svelte";
  import GuildErrorModal from "$lib/components/GuildErrorModal.svelte";
  import TelemetryChart from "$lib/components/TelemetryChart.svelte";
  import { invalidateAll } from "$app/navigation";
  import { onDestroy } from "svelte";

  let { data } = $props();

  let showGuildError = $state(false);
  let activeChart = $state<{ fetchUrl: string; label: string; unit: string } | null>(null);
  let lastUpdated = $state(Date.now());
  let secondsAgo = $state(0);

  $effect(() => {
    showGuildError = data.error === "not_in_guild";
  });

  // Refresh data every 30 seconds
  const refreshInterval = setInterval(async () => {
    await invalidateAll();
    lastUpdated = Date.now();
    secondsAgo = 0;
  }, 30_000);

  // Tick seconds-ago counter every second
  const tickInterval = setInterval(() => {
    secondsAgo = Math.floor((Date.now() - lastUpdated) / 1000);
  }, 1000);

  onDestroy(() => {
    clearInterval(refreshInterval);
    clearInterval(tickInterval);
  });
</script>

<GuildErrorModal
  open={showGuildError}
  inviteUrl={data.invite ?? "#"}
  onDismiss={() => (showGuildError = false)}
/>

<div class="max-w-[1200px] mx-auto my-2 px-4">
  <div class="text-center py-8 px-4 md:py-12 md:px-8">
    <h1 class="text-3xl md:text-5xl font-bold text-text-primary mb-4">
      Welcome to <span class="text-accent">EstMesh</span>
    </h1>
  </div>

  <!-- Stats bar -->
  <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
    <StatCard label="Active Nodes" subtitle="active past 24h">
      {#snippet icon()}
        <svg
          class="w-4 h-4 flex-shrink-0"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2V9M9 21H5a2 2 0 01-2-2V9m0 0h18"
          />
        </svg>
      {/snippet}
      <span class="text-4xl font-bold text-text-primary tabular-nums"
        ><CountUp value={data.stats.nodeCount} /></span
      >
    </StatCard>

    <StatCard label="Packets / hr" subtitle="db records last hour" onclick={() => activeChart = { fetchUrl: '/api/telemetry?metric=packets', label: 'Packets / hr', unit: '' }}>
      {#snippet icon()}
        <svg
          class="w-4 h-4 flex-shrink-0"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M13 10V3L4 14h7v7l9-11h-7z"
          />
        </svg>
      {/snippet}
      <span class="text-4xl font-bold text-accent tabular-nums"
        ><CountUp value={data.stats.packetsPerHour} /></span
      >
    </StatCard>

    <StatCard label="Avg Ch. Util" subtitle="past hour average" onclick={() => activeChart = { fetchUrl: '/api/telemetry?metric=channel_util', label: 'Avg Channel Util', unit: '%' }}>
      {#snippet icon()}
        <svg
          class="w-4 h-4 flex-shrink-0"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
          />
        </svg>
      {/snippet}
      {#if data.stats.avgChannelUtil !== null}
        <span
          class="text-4xl font-bold tabular-nums
          {data.stats.avgChannelUtil > 50
            ? 'text-red-400'
            : data.stats.avgChannelUtil > 25
              ? 'text-yellow-400'
              : 'text-green-400'}"
        >
          <CountUp value={data.stats.avgChannelUtil} decimals={1} /><span
            class="text-2xl font-medium">%</span
          >
        </span>
      {:else}
        <span class="text-4xl font-bold text-text-muted">—</span>
      {/if}
    </StatCard>

    <StatCard label="Avg Air TX" subtitle="past hour average" onclick={() => activeChart = { fetchUrl: '/api/telemetry?metric=air_util_tx', label: 'Avg Air TX', unit: '%' }}>
      {#snippet icon()}
        <svg
          class="w-4 h-4 flex-shrink-0"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0"
          />
        </svg>
      {/snippet}
      {#if data.stats.avgAirUtilTx !== null}
        <span
          class="text-4xl font-bold tabular-nums
          {data.stats.avgAirUtilTx > 50
            ? 'text-red-400'
            : data.stats.avgAirUtilTx > 25
              ? 'text-yellow-400'
              : 'text-green-400'}"
        >
          <CountUp value={data.stats.avgAirUtilTx} decimals={1} /><span class="text-2xl font-medium"
            >%</span
          >
        </span>
      {:else}
        <span class="text-4xl font-bold text-text-muted">—</span>
      {/if}
    </StatCard>
  </div>

  <div class="flex flex-col lg:flex-row gap-6">
    <div class="bg-bg-secondary rounded-2xl border border-border p-6 flex-1">
      <div class="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div class="flex items-center gap-2">
          <h2 class="text-xl font-bold text-text-primary">Recent Nodes <span>({data.nodes.length})</span></h2>
          <span class="flex items-center gap-1 text-xs text-accent bg-accent/10 px-2 py-0.5 rounded-full">
            <span class="w-1.5 h-1.5 rounded-full bg-accent animate-pulse inline-block"></span>
            {secondsAgo < 5 ? 'Live' : `${secondsAgo}s ago`}
          </span>
        </div>
        <a href="/nodes" class="flex items-center gap-2 bg-accent text-bg-primary px-4 py-2 sm:px-5 sm:py-2.5 rounded-lg no-underline font-semibold text-sm sm:text-base hover:bg-accent-hover hover:-translate-y-0.5 transition-all">View All Nodes</a>
      </div>
      <div class="flex flex-col gap-2 max-h-[500px] overflow-y-auto">
        {#if data.nodes.length === 0}
          <p class="text-text-secondary text-center py-4">No nodes found</p>
        {:else}
          {#each data.nodes as node}
            <NodeCard {node} timestamp={node.last_contacted} />
          {/each}
        {/if}
      </div>
    </div>

    <div class="bg-bg-secondary rounded-2xl border border-border p-6 flex-1">
      <div class="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div class="flex items-center gap-2">
          <h2 class="text-xl font-bold text-text-primary">Recent Messages</h2>
          <span class="flex items-center gap-1 text-xs text-accent bg-accent/10 px-2 py-0.5 rounded-full">
            <span class="w-1.5 h-1.5 rounded-full bg-accent animate-pulse inline-block"></span>
            {secondsAgo < 5 ? 'Live' : `${secondsAgo}s ago`}
          </span>
        </div>
        <a href="/messages" class="flex items-center gap-2 bg-accent text-bg-primary px-4 py-2 sm:px-5 sm:py-2.5 rounded-lg no-underline font-semibold text-sm sm:text-base hover:bg-accent-hover hover:-translate-y-0.5 transition-all">View All Messages</a>
      </div>
      <div class="flex flex-col gap-2 max-h-[500px] overflow-y-auto">
        {#if data.messages.length === 0}
          <p class="text-text-secondary text-center py-4">No messages found</p>
        {:else}
          {#each data.messages as message}
            <MessageCard {message} />
          {/each}
        {/if}
      </div>
    </div>
  </div>
</div>

{#if activeChart}
  <TelemetryChart
    fetchUrl={activeChart.fetchUrl}
    label={activeChart.label}
    unit={activeChart.unit}
    onClose={() => { activeChart = null; }}
  />
{/if}
