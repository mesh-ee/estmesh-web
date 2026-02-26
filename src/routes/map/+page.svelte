<script lang="ts">
	import { onMount, onDestroy } from 'svelte';

	let { data } = $props();

	let mapEl: HTMLDivElement;
	let leafletMap: import('leaflet').Map | null = null;
	let linkLayerGroup: import('leaflet').LayerGroup | null = null;
	let showLinks = $state(true);
	let linkCount = $state(0);

	const roleColors: Record<string, string> = {
		ROUTER: '#F54927',
		ROUTER_LATE: '#F7826A',
		REPEATER: '#f97316',
		CLIENT_MUTE: '#8b5cf6',
		TRACKER: '#3b82f6',
		SENSOR: '#eab308',
		CLIENT: '#67EA94',
		12: "#EBEB49"
	};

	const defaultColor = '#67EA94';

	function getColor(role: string | null): string {
		if (!role) return defaultColor;
		return roleColors[role] || defaultColor;
	}

	function getRssiColor(rssi: number): string {
		if (rssi >= -100) return '#67EA94';  // good
		if (rssi >= -110) return '#eab308';  // medium
		if (rssi >= -120) return '#f97316';  // poor
		return '#ef4444';                    // very poor
	}

	// SNR stored as actual dB float in the route table
	function getSnrColor(snr: number): string {
		if (snr >= 5)   return '#67EA94';  // good
		if (snr >= 0)   return '#eab308';  // medium
		if (snr >= -10) return '#f97316';  // poor
		return '#ef4444';                  // very poor
	}

	// Compute which roles are actually present in the data
	let presentRoles = $derived(() => {
		const roles = new Set<string>();
		for (const node of data.nodes) {
			if (node.role) roles.add(node.role);
		}
		// Group ROUTER and ROUTER_CLIENT
		const entries: Array<{ role: string; color: string }> = [];
		const seen = new Set<string>();
		for (const role of roles) {
			const color = getColor(role);
			const key = color + role;
			if (!seen.has(key)) {
				seen.add(key);
				entries.push({ role, color });
			}
		}
		// Add default for nodes without role
		if (data.nodes.some(n => !n.role)) {
			entries.push({ role: 'Other', color: defaultColor });
		}
		return entries;
	});

	function timeAgo(unixSecs: number | null): string {
		if (!unixSecs) return 'Unknown';
		const diff = Math.floor(Date.now() / 1000 - unixSecs);
		if (diff < 60) return `${diff}s ago`;
		if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
		if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
		return `${Math.floor(diff / 86400)}d ago`;
	}

	type NodeData = typeof data.nodes[0];

	function singlePopup(node: NodeData): string {
		const name = node.longName || node.shortName || 'Unknown';
		const role = node.role || 'Unknown';
		return `
			<a href="/node/${node.id}" style="color:#67EA94;font-weight:bold;text-decoration:none;font-size:13px;">${name}</a>
			<div style="margin-top:5px;display:flex;flex-direction:column;gap:3px;">
				<span style="color:#a0a0a0;font-size:11px;">Role: <span style="color:#e0e0e0;">${role}</span></span>
				<span style="color:#a0a0a0;font-size:11px;">Last seen: <span style="color:#e0e0e0;">${timeAgo(node.rxTime)}</span></span>
			</div>
		`;
	}

	function groupPopup(nodes: NodeData[]): string {
		const rows = nodes.map(node => {
			const name = node.longName || node.shortName || 'Unknown';
			const role = node.role || 'Unknown';
			return `
				<div style="padding:6px 0;border-bottom:1px solid #2a2a2a;">
					<a href="/node/${node.id}" style="color:#67EA94;font-weight:bold;text-decoration:none;font-size:12px;">${name}</a>
					<div style="margin-top:3px;display:flex;gap:8px;">
						<span style="color:#a0a0a0;font-size:10px;">${role}</span>
						<span style="color:#a0a0a0;font-size:10px;">${timeAgo(node.rxTime)}</span>
					</div>
				</div>
			`;
		}).join('');
		return `
			<div style="color:#a0a0a0;font-size:10px;font-weight:600;margin-bottom:4px;">${nodes.length} nodes at this location</div>
			<div style="max-height:220px;overflow-y:auto;">${rows}</div>
		`;
	}

	onMount(async () => {
		const L = (await import('leaflet')).default;

		leafletMap = L.map(mapEl, { zoomControl: true, scrollWheelZoom: true })
			.setView([58.5953, 25.0136], 7);

		L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
			attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/">CARTO</a>',
			maxZoom: 19,
			subdomains: 'abcd'
		}).addTo(leafletMap);

		// Build nodeId → position/name map for receiver lookups
		const nodePos = new Map<number, { lat: number; lng: number; name: string }>();
		for (const node of data.nodes) {
			nodePos.set(node.id, {
				lat: node.latitude,
				lng: node.longitude,
				name: node.longName || node.shortName || `Node ${node.id}`,
			});
		}

		// Deduplicate A→B and B→A into one link, keeping the entry with best RSSI
		const pairMap = new Map<string, typeof data.links[0]>();
		for (const link of data.links) {
			const a = Math.min(link.senderId, link.receiverId);
			const b = Math.max(link.senderId, link.receiverId);
			const key = `${a}-${b}`;
			const existing = pairMap.get(key);
			if (!existing || link.bestRssi > existing.bestRssi) {
				pairMap.set(key, link);
			}
		}

		// Deduplicate route links by pair + type, keeping best SNR
		const routePairMap = new Map<string, typeof data.routeLinks[0]>();
		for (const link of data.routeLinks) {
			const a = Math.min(link.senderId, link.receiverId);
			const b = Math.max(link.senderId, link.receiverId);
			const key = `${a}-${b}-${link.linkType}`;
			const existing = routePairMap.get(key);
			if (!existing ||
				(link.bestSnr !== null && (existing.bestSnr === null || link.bestSnr > existing.bestSnr)) ||
				(!existing.bestSnr && link.lastSeen > existing.lastSeen)) {
				routePairMap.set(key, link);
			}
		}

		// Flatten both maps into a unified type, then group by node pair so
		// multiple link types between the same two nodes render as one clickable line
		type AnyLink = {
			senderId: number; receiverId: number;
			linkType: 'rx' | 'neighbor' | 'traceroute' | 'routing_ack';
			bestRssi: number | null; bestSnr: number | null;
			packetCount: number; lastSeen: number;
		};

		const allLinks: AnyLink[] = [
			...Array.from(pairMap.values()).map(l => ({
				senderId: l.senderId, receiverId: l.receiverId,
				linkType: 'rx' as const,
				bestRssi: l.bestRssi, bestSnr: l.bestSnr,
				packetCount: l.packetCount, lastSeen: l.lastSeen,
			})),
			...Array.from(routePairMap.values()).map(l => ({
				senderId: l.senderId, receiverId: l.receiverId,
				linkType: l.linkType,
				bestRssi: null, bestSnr: l.bestSnr,
				packetCount: l.packetCount, lastSeen: l.lastSeen,
			})),
		];

		const linkGroups = new Map<string, AnyLink[]>();
		for (const link of allLinks) {
			const a = Math.min(link.senderId, link.receiverId);
			const b = Math.max(link.senderId, link.receiverId);
			const key = `${a}-${b}`;
			const group = linkGroups.get(key) ?? [];
			group.push(link);
			linkGroups.set(key, group);
		}

		linkCount = linkGroups.size;

		// Populated during node rendering below; referenced by polyline event handlers via closure
		const nodeMarkerMap  = new Map<number, import('leaflet').CircleMarker>();
		const groupMarkerMap = new Map<number, { marker: import('leaflet').Marker; count: number }>();

		linkLayerGroup = L.layerGroup().addTo(leafletMap);

		const TYPE_LABELS: Record<string, string> = {
			rx: 'RF Link', neighbor: 'Neighbor Info',
			traceroute: 'Traceroute', routing_ack: 'Routing ACK',
		};

		for (const group of linkGroups.values()) {
			const first = group[0];
			// Try both directions — different entries in the group may have senderId/receiverId swapped
			const idA = Math.min(first.senderId, first.receiverId);
			const idB = Math.max(first.senderId, first.receiverId);
			const sender   = nodePos.get(idA);
			const receiver = nodePos.get(idB);
			if (!sender || !receiver) continue;
			// Use canonical IDs for popup links so both always resolve
			const canonicalSenderId   = idA;
			const canonicalReceiverId = idB;

			// Line style — for single entry keep its dashes; for multiple use solid
			const single = group.length === 1 ? group[0] : null;
			const rxLink       = group.find(l => l.linkType === 'rx');
			const neighborLink = group.find(l => l.linkType === 'neighbor');
			const lineColor =
				rxLink                          ? getRssiColor(rxLink.bestRssi!)      :
				neighborLink?.bestSnr != null   ? getSnrColor(neighborLink.bestSnr)   :
				group.some(l => l.linkType === 'traceroute') ? '#3b82f6'              :
				'#8b5cf6';
			const dashArray =
				single?.linkType === 'traceroute'  ? '6 4'    :
				single?.linkType === 'routing_ack' ? '2 5'    :
				undefined;
			const weight = single && (single.linkType === 'traceroute' || single.linkType === 'routing_ack') ? 1.5 : 2;

			// Popup header (node names shown once)
			const header = `
				<div style="font-size:11px;color:#a0a0a0;min-width:170px;">
					<div style="margin-bottom:${group.length > 1 ? 3 : 6}px;">
						<a href="/node/${canonicalSenderId}" style="color:#67EA94;text-decoration:none;">${sender.name}</a>
						<span style="color:#555;"> ↔ </span>
						<a href="/node/${canonicalReceiverId}" style="color:#67EA94;text-decoration:none;">${receiver.name}</a>
					</div>
					${group.length > 1 ? `<div style="color:#555;font-size:10px;margin-bottom:4px;">${group.length} link types</div>` : ''}
			`;

			const rows = group.map((l, i) => {
				const rssiColor = l.bestRssi != null ? getRssiColor(l.bestRssi) : '';
				const snrColor  = l.bestSnr  != null ? getSnrColor(l.bestSnr)   : '';
				return `
					<div style="padding:5px 0;${i > 0 ? 'border-top:1px solid #222;' : ''}">
						<div style="color:#e0e0e0;font-weight:600;font-size:11px;margin-bottom:3px;">${TYPE_LABELS[l.linkType]}</div>
						<div style="display:flex;flex-direction:column;gap:2px;">
							${l.bestRssi != null ? `<span>RSSI: <span style="color:${rssiColor};font-weight:600;">${l.bestRssi} dBm</span></span>` : ''}
							${l.bestSnr  != null ? `<span>SNR: <span style="color:${l.linkType === 'neighbor' ? snrColor : '#e0e0e0'};${l.linkType === 'neighbor' ? 'font-weight:600;' : ''}">${l.linkType === 'neighbor' ? l.bestSnr.toFixed(2) + ' dB' : l.bestSnr}</span></span>` : ''}
							<span>${l.linkType === 'rx' ? 'Packets' : 'Count'} (24h): <span style="color:#e0e0e0;">${l.packetCount}</span></span>
							<span>Last seen: <span style="color:#e0e0e0;">${timeAgo(l.lastSeen)}</span></span>
						</div>
					</div>
				`;
			}).join('');

			const pline = L.polyline(
				[[sender.lat, sender.lng], [receiver.lat, receiver.lng]],
				{ color: lineColor, weight, opacity: 0.65, dashArray }
			)
				.bindPopup(header + rows + '</div>', { maxHeight: 320 })
				.addTo(linkLayerGroup);

			pline.on('popupopen', () => {
				for (const id of [canonicalSenderId, canonicalReceiverId]) {
					const single = nodeMarkerMap.get(id);
					if (single) {
						single.setRadius(10);
						single.setStyle({ color: '#ffffff', weight: 3 });
					} else {
						const grp = groupMarkerMap.get(id);
						if (grp) {
							grp.marker.setIcon(L.divIcon({
								html: `<div class="node-stack-badge node-stack-badge--active">${grp.count}</div>`,
								className: '', iconSize: [24, 24], iconAnchor: [12, 12],
							}));
						}
					}
				}
			});
			pline.on('popupclose', () => {
				for (const id of [canonicalSenderId, canonicalReceiverId]) {
					const single = nodeMarkerMap.get(id);
					if (single) {
						single.setRadius(6);
						single.setStyle({ color: single.options.fillColor as string, weight: 1 });
					} else {
						const grp = groupMarkerMap.get(id);
						if (grp) {
							grp.marker.setIcon(L.divIcon({
								html: `<div class="node-stack-badge">${grp.count}</div>`,
								className: '', iconSize: [24, 24], iconAnchor: [12, 12],
							}));
						}
					}
				}
			});
		}

		// Group nodes that share the exact same coordinates
		const groups = new Map<string, NodeData[]>();
		for (const node of data.nodes) {
			const key = `${node.latitude},${node.longitude}`;
			const g = groups.get(key) ?? [];
			g.push(node);
			groups.set(key, g);
		}

		for (const group of groups.values()) {
			const { latitude: lat, longitude: lng } = group[0];

			if (group.length === 1) {
				// Single node — original circleMarker
				const node = group[0];
				const color = getColor(node.role);
				const shortLabel = node.shortName || '';

				const marker = L.circleMarker([lat, lng], {
					radius: 6,
					fillColor: color,
					color: color,
					weight: 1,
					opacity: 0.8,
					fillOpacity: 0.8
				})
					.bindPopup(singlePopup(node))
					.bindTooltip(shortLabel, {
						permanent: true,
						direction: 'bottom',
						offset: [0, 6],
						className: 'node-label'
					})
					.addTo(leafletMap!);
				nodeMarkerMap.set(node.id, marker);
			} else {
				// Multiple nodes at same position — stack badge
				const label = group.map(n => n.shortName || '?').join(', ');

				const gMarker = L.marker([lat, lng], {
					icon: L.divIcon({
						html: `<div class="node-stack-badge">${group.length}</div>`,
						className: '',
						iconSize: [24, 24],
						iconAnchor: [12, 12]
					})
				})
					.bindPopup(groupPopup(group), { minWidth: 180 })
					.bindTooltip(label, {
						permanent: true,
						direction: 'bottom',
						offset: [0, 6],
						className: 'node-label'
					})
					.addTo(leafletMap!);

				// Register every node in this group so link highlights can find the marker
				for (const n of group) {
					groupMarkerMap.set(n.id, { marker: gMarker, count: group.length });
				}
			}
		}
	});

	onDestroy(() => {
		leafletMap?.remove();
		leafletMap = null;
	});

	function toggleLinks() {
		showLinks = !showLinks;
		if (!linkLayerGroup || !leafletMap) return;
		if (showLinks) {
			linkLayerGroup.addTo(leafletMap);
		} else {
			linkLayerGroup.remove();
		}
	}
</script>

<svelte:head>
	<link
		rel="stylesheet"
		href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
		integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY="
		crossorigin=""
	/>
	<title>Map — EstMesh</title>
</svelte:head>

<style>
	/* Strip main padding so map fills the full remaining height */
	:global(main:has(> .map-root)) {
		padding: 0;
		overflow: hidden;
	}
	:global(.node-label) {
		background: transparent !important;
		border: none !important;
		box-shadow: none !important;
		color: #ffffff !important;
		font-size: 10px;
		font-weight: 600;
		white-space: nowrap;
		padding: 0 !important;
		text-shadow: 0 0 4px #000, 0 0 4px #000, 1px 1px 2px #000;
	}
	:global(.node-label::before) {
		display: none !important;
	}
	/* Stack badge for co-located nodes */
	:global(.node-stack-badge) {
		width: 24px;
		height: 24px;
		background: #1a1a1a;
		border: 2px solid #67EA94;
		color: #67EA94;
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 11px;
		font-weight: 700;
		box-shadow: 0 0 6px rgba(103,234,148,0.4);
		transition: border-color 0.15s, box-shadow 0.15s, color 0.15s;
	}
	:global(.node-stack-badge--active) {
		border-color: #ffffff !important;
		color: #ffffff !important;
		box-shadow: 0 0 10px rgba(255,255,255,0.55) !important;
	}
	/* Dark-theme Leaflet popups */
	:global(.leaflet-popup-content-wrapper) {
		background: #1a1a1a !important;
		border: 1px solid #333 !important;
		border-radius: 10px !important;
		box-shadow: 0 4px 16px rgba(0,0,0,0.6) !important;
		color: #e0e0e0 !important;
	}
	:global(.leaflet-popup-tip) {
		background: #1a1a1a !important;
	}
	:global(.leaflet-popup-close-button) {
		color: #a0a0a0 !important;
	}
	:global(.leaflet-popup-close-button:hover) {
		color: #ffffff !important;
	}
</style>

<div class="map-root relative w-full h-full">
	<div bind:this={mapEl} class="w-full h-full z-0"></div>

	<!-- Map controls panel -->
	<div class="absolute bottom-4 right-4 z-[1000] flex flex-col gap-2 items-end">

		<!-- RF Links toggle -->
		<button
			onclick={toggleLinks}
			class="bg-black/70 backdrop-blur-sm rounded-lg px-3 py-2 text-xs flex items-center gap-2 cursor-pointer hover:bg-black/90 transition-colors border border-transparent hover:border-white/10"
		>
			<span
				class="w-2.5 h-2.5 rounded-full inline-block flex-shrink-0 transition-colors"
				style="background: {showLinks ? '#67EA94' : '#555'};"
			></span>
			<span class="text-text-secondary">RF Links {linkCount > 0 ? `(${linkCount})` : ''}</span>
		</button>

		<!-- Link legend (shown when links are visible) -->
		{#if showLinks && linkCount > 0}
			<div class="bg-black/70 backdrop-blur-sm rounded-lg px-3 py-2 text-xs">
				<div class="text-text-secondary font-semibold mb-1.5">Signal (RSSI / SNR)</div>
				{#each [
					{ label: 'Good', color: '#67EA94' },
					{ label: 'Medium', color: '#eab308' },
					{ label: 'Poor', color: '#f97316' },
					{ label: 'Very poor', color: '#ef4444' },
				] as entry}
					<div class="flex items-center gap-2 py-0.5">
						<span class="w-5 h-0.5 inline-block flex-shrink-0 rounded" style="background: {entry.color};"></span>
						<span class="text-text-secondary">{entry.label}</span>
					</div>
				{/each}
				<div class="border-t border-white/10 mt-1.5 pt-1.5 flex flex-col gap-0.5">
					<div class="flex items-center gap-2 py-0.5">
						<span class="w-5 h-0.5 inline-block flex-shrink-0 rounded" style="background: #3b82f6;"></span>
						<span class="text-text-secondary">Traceroute</span>
					</div>
					<div class="flex items-center gap-2 py-0.5">
						<svg class="w-5 h-0.5 flex-shrink-0" style="overflow:visible"><line x1="0" y1="0" x2="20" y2="0" stroke="#8b5cf6" stroke-width="1.5" stroke-dasharray="2 4"/></svg>
						<span class="text-text-secondary">Routing ACK</span>
					</div>
				</div>
			</div>
		{/if}

		<!-- Node role legend -->
		<div class="bg-black/70 backdrop-blur-sm rounded-lg px-3 py-2 text-xs">
			<div class="text-text-secondary font-semibold mb-1.5">Node Roles</div>
			{#each presentRoles() as { role, color }}
				<div class="flex items-center gap-2 py-0.5">
					<span class="w-2.5 h-2.5 rounded-full inline-block flex-shrink-0" style="background: {color};"></span>
					<span class="text-text-secondary">{#if role === '12'}CLIENT_BASE{:else}{role}{/if}</span>
				</div>
			{/each}
		</div>
	</div>
</div>
