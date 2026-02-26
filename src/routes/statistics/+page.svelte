<script lang="ts">
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const ROLE_COLORS: Record<string, string> = {
		ROUTER: 'bg-accent/20 text-accent',
		ROUTER_LATE: 'bg-yellow-500/20 text-yellow-400',
		REPEATER: 'bg-blue-500/20 text-blue-400',
		TRACKER: 'bg-orange-500/20 text-orange-400',
		SENSOR: 'bg-purple-500/20 text-purple-400',
		TAK: 'bg-red-500/20 text-red-400',
		TAK_TRACKER: 'bg-red-500/20 text-red-400',
		CLIENT_HIDDEN: 'bg-zinc-500/20 text-zinc-400',
		LOST_AND_FOUND: 'bg-amber-500/20 text-amber-400',
		CLIENT: 'bg-zinc-500/20 text-zinc-400',
		CLIENT_MUTE: 'bg-zinc-500/20 text-zinc-400',
		CLIENT_BASE: 'bg-zinc-500/20 text-zinc-400'
	};

	function roleColor(role: string) {
		return ROLE_COLORS[role] ?? 'bg-zinc-500/20 text-zinc-400';
	}

	function nodeName(node: { longName: string | null; shortName: string | null; shortId: string | null; id: number }) {
		return node.longName || node.shortName || node.shortId || String(node.id);
	}

	const maxPackets = $derived(data.topSenders[0]?.packetCount ?? 1);
	const maxAirUtil = $derived(data.topAirUtil[0]?.airUtil ?? 1);
	const maxChannelUtil = $derived(data.topChannelUtil[0]?.channelUtil ?? 1);
	const maxHwCount = $derived(data.topHwModels[0]?.count ?? 1);
	const maxRoleCount = $derived(data.topRoles[0]?.count ?? 1);
</script>

<svelte:head>
	<title>Statistics — EstMesh</title>
</svelte:head>

<div class="max-w-[1100px] mx-auto my-8 px-4">
	<div class="mb-8">
		<h1 class="text-3xl md:text-4xl font-bold text-text-primary">Network Statistics</h1>
		<p class="text-text-secondary mt-1">Live mesh network analytics and node breakdown</p>
	</div>

	<!-- Top stat -->
	<div class="mb-8">
		<div class="bg-bg-secondary rounded-2xl border border-border p-6 flex items-center gap-4 max-w-xs">
			<div class="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center text-accent text-2xl">
				&#9741;
			</div>
			<div>
				<div class="text-3xl font-bold text-text-primary">{data.totalNodes.toLocaleString()}</div>
				<div class="text-text-secondary text-sm mt-0.5">Total recorded nodes</div>
			</div>
		</div>
	</div>

	<!-- Top 3 stats grids -->
	<div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
		<!-- Top packet senders -->
		<div class="bg-bg-secondary rounded-2xl border border-border p-4 md:p-6">
			<h2 class="text-lg font-semibold text-text-primary mb-1">Top Senders</h2>
			<p class="text-text-muted text-xs mb-4">Packets in the last 3 hours</p>
			{#if data.topSenders.length === 0}
				<p class="text-text-muted text-sm">No packets recorded in last 3h</p>
			{:else}
				<ol class="space-y-2">
					{#each data.topSenders as node, i}
						<li class="flex items-center gap-3 group">
							<span class="text-xs font-mono w-5 text-center shrink-0 {i < 3 ? 'text-accent font-bold' : 'text-text-muted'}">
								{i + 1}
							</span>
							<div class="flex-1 min-w-0">
								<a
									href="/node/{node.id}"
									class="text-sm text-text-primary font-medium truncate block hover:text-accent transition-colors"
								>
									{nodeName(node)}
								</a>
								<div class="h-1.5 rounded-full bg-bg-tertiary mt-1.5 overflow-hidden">
									<div
										class="h-full rounded-full bg-accent/60 transition-all"
										style="width: {Math.round((node.packetCount / maxPackets) * 100)}%"
									></div>
								</div>
							</div>
							<span class="text-xs font-mono text-text-secondary shrink-0">{node.packetCount.toLocaleString()}</span>
						</li>
					{/each}
				</ol>
			{/if}
		</div>

		<!-- Top TX util -->
		<div class="bg-bg-secondary rounded-2xl border border-border p-4 md:p-6">
			<h2 class="text-lg font-semibold text-text-primary mb-1">Top TX Utilization</h2>
			<p class="text-text-muted text-xs mb-4">Highest air_util from latest telemetry</p>
			{#if data.topAirUtil.length === 0}
				<p class="text-text-muted text-sm">No telemetry data available</p>
			{:else}
				<ol class="space-y-2">
					{#each data.topAirUtil as node, i}
						<li class="flex items-center gap-3">
							<span class="text-xs font-mono w-5 text-center shrink-0 {i < 3 ? 'text-accent font-bold' : 'text-text-muted'}">
								{i + 1}
							</span>
							<div class="flex-1 min-w-0">
								<a
									href="/node/{node.id}"
									class="text-sm text-text-primary font-medium truncate block hover:text-accent transition-colors"
								>
									{nodeName(node)}
								</a>
								<div class="h-1.5 rounded-full bg-bg-tertiary mt-1.5 overflow-hidden">
									<div
										class="h-full rounded-full transition-all {node.airUtil > 50 ? 'bg-red-500/70' : node.airUtil > 25 ? 'bg-orange-400/70' : 'bg-accent/60'}"
										style="width: {Math.min(Math.round((node.airUtil / Math.max(maxAirUtil, 100)) * 100), 100)}%"
									></div>
								</div>
							</div>
							<span class="text-xs font-mono text-text-secondary shrink-0">{node.airUtil.toFixed(1)}%</span>
						</li>
					{/each}
				</ol>
			{/if}
		</div>

		<!-- Top channel util -->
		<div class="bg-bg-secondary rounded-2xl border border-border p-4 md:p-6">
			<h2 class="text-lg font-semibold text-text-primary mb-1">Top Channel Utilization</h2>
			<p class="text-text-muted text-xs mb-4">Highest channel_util from latest telemetry</p>
			{#if data.topChannelUtil.length === 0}
				<p class="text-text-muted text-sm">No telemetry data available</p>
			{:else}
				<ol class="space-y-2">
					{#each data.topChannelUtil as node, i}
						<li class="flex items-center gap-3">
							<span class="text-xs font-mono w-5 text-center shrink-0 {i < 3 ? 'text-accent font-bold' : 'text-text-muted'}">
								{i + 1}
							</span>
							<div class="flex-1 min-w-0">
								<a
									href="/node/{node.id}"
									class="text-sm text-text-primary font-medium truncate block hover:text-accent transition-colors"
								>
									{nodeName(node)}
								</a>
								<div class="h-1.5 rounded-full bg-bg-tertiary mt-1.5 overflow-hidden">
									<div
										class="h-full rounded-full transition-all {node.channelUtil > 50 ? 'bg-red-500/70' : node.channelUtil > 25 ? 'bg-orange-400/70' : 'bg-accent/60'}"
										style="width: {Math.min(Math.round((node.channelUtil / Math.max(maxChannelUtil, 100)) * 100), 100)}%"
									></div>
								</div>
							</div>
							<span class="text-xs font-mono text-text-secondary shrink-0">{node.channelUtil.toFixed(1)}%</span>
						</li>
					{/each}
				</ol>
			{/if}
		</div>
	</div>

	<!-- Hardware models + Roles -->
	<div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
		<!-- Top hardware models -->
		<div class="bg-bg-secondary rounded-2xl border border-border p-4 md:p-6">
			<h2 class="text-lg font-semibold text-text-primary mb-1">Hardware Models</h2>
			<p class="text-text-muted text-xs mb-4">Top 10 by node count</p>
			{#if data.topHwModels.length === 0}
				<p class="text-text-muted text-sm">No hardware model data</p>
			{:else}
				<ol class="space-y-2">
					{#each data.topHwModels as hw, i}
						<li class="flex items-center gap-3">
							<span class="text-xs font-mono w-5 text-center shrink-0 {i < 3 ? 'text-accent font-bold' : 'text-text-muted'}">
								{i + 1}
							</span>
							<div class="flex-1 min-w-0">
								<div class="text-sm text-text-primary font-medium truncate">{hw.displayName}</div>
								<div class="h-1.5 rounded-full bg-bg-tertiary mt-1.5 overflow-hidden">
									<div
										class="h-full rounded-full bg-accent/60"
										style="width: {Math.round((hw.count / maxHwCount) * 100)}%"
									></div>
								</div>
							</div>
							<span class="text-xs font-mono text-text-secondary shrink-0">{hw.count.toLocaleString()}</span>
						</li>
					{/each}
				</ol>
			{/if}
		</div>

		<!-- Top roles -->
		<div class="bg-bg-secondary rounded-2xl border border-border p-4 md:p-6">
			<h2 class="text-lg font-semibold text-text-primary mb-1">Node Roles</h2>
			<p class="text-text-muted text-xs mb-4">Top 10 by node count</p>
			{#if data.topRoles.length === 0}
				<p class="text-text-muted text-sm">No role data</p>
			{:else}
				<ol class="space-y-2">
					{#each data.topRoles as r, i}
						<li class="flex items-center gap-3">
							<span class="text-xs font-mono w-5 text-center shrink-0 {i < 3 ? 'text-accent font-bold' : 'text-text-muted'}">
								{i + 1}
							</span>
							<div class="flex-1 min-w-0 flex items-center gap-2">
								<span class="text-xs font-mono px-1.5 py-0.5 rounded {roleColor(r.role)}">{r.role}</span>
								<div class="flex-1 h-1.5 rounded-full bg-bg-tertiary overflow-hidden">
									<div
										class="h-full rounded-full bg-accent/60"
										style="width: {Math.round((r.count / maxRoleCount) * 100)}%"
									></div>
								</div>
							</div>
							<span class="text-xs font-mono text-text-secondary shrink-0">{r.count.toLocaleString()}</span>
						</li>
					{/each}
				</ol>
			{/if}
		</div>
	</div>

	<!-- Infrastructure nodes table -->
	<div class="bg-bg-secondary rounded-2xl border border-border p-4 md:p-6">
		<div class="flex flex-wrap items-center justify-between gap-2 mb-4">
			<div>
				<h2 class="text-lg font-semibold text-text-primary">Infrastructure Nodes</h2>
				<p class="text-text-muted text-xs mt-0.5">
					Nodes that are not CLIENT, CLIENT_MUTE, or CLIENT_BASE &mdash;
					<span class="text-text-secondary">{data.infraNodes.length} nodes</span>
				</p>
			</div>
		</div>

		{#if data.infraNodes.length === 0}
			<p class="text-text-muted text-sm">No infrastructure nodes found</p>
		{:else}
			<div class="overflow-x-auto -mx-4 md:mx-0">
				<table class="w-full text-sm min-w-[560px]">
					<thead>
						<tr class="text-left text-text-muted text-xs border-b border-border">
							<th class="pb-2 px-4 md:px-0 font-medium">Node</th>
							<th class="pb-2 px-2 font-medium">Role</th>
							<th class="pb-2 px-2 font-medium hidden sm:table-cell">Hardware</th>
							<th class="pb-2 px-2 font-medium hidden md:table-cell">Short ID</th>
							<th class="pb-2 px-2 font-medium">Owner</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-border">
						{#each data.infraNodes as node}
							<tr class="hover:bg-bg-hover transition-colors">
								<td class="py-2.5 px-4 md:px-0 pr-2">
									<a href="/node/{node.id}" class="text-text-primary font-medium hover:text-accent transition-colors truncate block max-w-[180px]">
										{node.longName || node.shortName || node.shortId || String(node.id)}
									</a>
								</td>
								<td class="py-2.5 px-2">
									<span class="text-xs font-mono px-1.5 py-0.5 rounded {roleColor(node.role)}">{node.role}</span>
								</td>
								<td class="py-2.5 px-2 hidden sm:table-cell">
									<span class="text-text-secondary text-xs truncate block max-w-[140px]">{node.hwDisplayName}</span>
								</td>
								<td class="py-2.5 px-2 hidden md:table-cell">
									<span class="text-text-muted text-xs font-mono">{node.shortId ?? '—'}</span>
								</td>
								<td class="py-2.5 px-2">
									{#if node.ownerUsername}
										<a href="/user/{node.ownerUsername}" class="text-xs text-accent hover:underline">{node.ownerUsername}</a>
									{:else}
										<span class="text-text-muted text-xs">—</span>
									{/if}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</div>
</div>
