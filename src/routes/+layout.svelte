<script lang="ts">
	import favicon from '$lib/assets/favicon.svg';
	import '../app.css';
	import Avatar from '$lib/components/Avatar.svelte';
	import MqttRequestModal from '$lib/components/MqttRequestModal.svelte';

	let { children, data } = $props();

	let mqttModalOpen = $state(false);
	let mobileMenuOpen = $state(false);

	let searchQuery = $state('');
	let searchResults = $state<{
		nodes: Array<{ id: number; long_name: string | null; short_name: string | null; short_id: string | null; device_image: string | null }>;
		users: Array<{ id: number; username: string; profile_pic: string | null }>;
	}>({ nodes: [], users: [] });
	let searchLoading = $state(false);
	let showResults = $state(false);
	let debounceTimer: ReturnType<typeof setTimeout>;

	async function handleSearch() {
		const query = searchQuery.trim();

		if (query.length < 2) {
			searchResults = { nodes: [], users: [] };
			showResults = false;
			return;
		}

		searchLoading = true;
		showResults = true;

		try {
			const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
			if (res.ok) {
				searchResults = await res.json();
			}
		} catch {
			console.error('Search failed');
		}

		searchLoading = false;
	}

	function onSearchInput() {
		clearTimeout(debounceTimer);
		debounceTimer = setTimeout(handleSearch, 150);
	}

	function onSearchFocus() {
		if (searchQuery.trim().length >= 2) {
			showResults = true;
		}
	}

	function onSearchBlur() {
		setTimeout(() => {
			showResults = false;
		}, 200);
	}
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="h-dvh flex flex-col bg-bg-primary font-sans text-text-primary overflow-hidden">
	<header class="bg-bg-secondary px-4 md:px-8 py-4 border-b border-border">
		<!-- Desktop nav -->
		<nav class="hidden md:grid grid-cols-[1fr_minmax(300px,600px)_1fr] items-center max-w-[1200px] mx-auto gap-4">
			<div class="flex items-center">
				<a href="/" class="text-2xl font-bold text-accent tracking-tight hover:text-accent-hover transition-colors pr-2">EstMesh</a>
				<a href="/map" class="ml-4 text-lg text-text-secondary hover:text-text-primary transition-colors relative top-[1px]">Map</a>
				<a href="/statistics" class="ml-4 text-lg text-text-secondary hover:text-text-primary transition-colors relative top-[1px]">Statistics</a>
				<a href="https://wiki.estmesh.ee" target="_blank" class="ml-4 text-lg text-text-secondary hover:text-text-primary transition-colors relative top-[1px]">WiKi</a>
			</div>

			<div class="flex justify-center w-full">
				<div class="relative w-full">
					<input
						type="text"
						placeholder="Search nodes or users..."
						bind:value={searchQuery}
						oninput={onSearchInput}
						onfocus={onSearchFocus}
						onblur={onSearchBlur}
						class="w-full py-2 px-4 pr-10 bg-bg-tertiary border border-border rounded-lg text-text-primary text-sm placeholder:text-text-muted focus:outline-none focus:border-accent transition-colors"
					/>
					<div class="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted">
						{#if searchLoading}
							<svg class="animate-spin w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
								<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
								<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
							</svg>
						{:else}
							<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
							</svg>
						{/if}
					</div>

					{#if showResults && (searchResults.nodes.length > 0 || searchResults.users.length > 0)}
						<div class="absolute top-full left-0 right-0 mt-2 bg-bg-secondary border border-border rounded-xl shadow-lg overflow-hidden z-50 text-left">
							{#if searchResults.users.length > 0}
								<div class="px-4 py-2 text-xs text-text-muted uppercase tracking-wide bg-bg-tertiary">Users</div>
								{#each searchResults.users as user}
									<a href="/user/{user.id}" class="flex items-center gap-3 px-4 py-3 hover:bg-bg-hover transition-colors no-underline border-b border-border last:border-b-0">
										<Avatar src={user.profile_pic} fallback={user.username} size="sm" />
										<span class="text-text-primary font-medium">{user.username}</span>
									</a>
								{/each}
							{/if}

							{#if searchResults.nodes.length > 0}
								<div class="px-4 py-2 text-xs text-text-muted uppercase tracking-wide bg-bg-tertiary">Nodes</div>
								{#each searchResults.nodes as node}
									<a href="/node/{node.id}" class="flex items-center gap-3 px-4 py-3 hover:bg-bg-hover transition-colors no-underline border-b border-border last:border-b-0">
										{#if node.device_image}
											<img src="/devices/{node.device_image}" alt="" class="w-8 h-8" />
										{/if}
										<div class="flex-1 min-w-0">
											<span class="text-text-primary font-medium block truncate">
												{node.long_name || node.short_name || `Node ${node.id}`}
											</span>
											{#if node.short_id}
												<span class="text-text-muted text-sm">{node.short_id}</span>
											{/if}
										</div>
									</a>
								{/each}
							{/if}
						</div>
					{:else if showResults && searchQuery.trim().length >= 2 && !searchLoading}
						<div class="absolute top-full left-0 right-0 mt-2 bg-bg-secondary border border-border rounded-xl shadow-lg overflow-hidden z-50 p-4 text-center text-text-secondary">
							No results found
						</div>
					{/if}
				</div>
			</div>

			<div class="flex justify-end">
				{#if data.user}
					<div class="flex items-center gap-3">
					{#if data.ownedNodes && data.ownedNodes.length > 0}
						<button
							onclick={() => mqttModalOpen = true}
							class="text-sm px-3 py-2 bg-bg-tertiary border border-border rounded-lg text-text-primary hover:bg-bg-hover hover:border-accent transition-all"
						>
							MQTT Request
						</button>
					{/if}
					<a href="/user/{data.user.id}" class="flex items-center gap-2 no-underline px-3 py-2 rounded-lg hover:bg-bg-hover transition-colors">
						<Avatar src={data.user.profile_pic} fallback={data.user.username} size="sm" border />
						<span class="text-text-primary font-medium">{data.user.username}</span>
					</a>
						<a href="/auth/logout" class="text-text-secondary no-underline px-4 py-2 rounded-lg text-sm hover:text-text-primary hover:bg-bg-hover transition-all">Logout</a>
					</div>
				{:else}
					<a href="/auth/discord" class="flex items-center gap-2 bg-accent text-bg-primary px-5 py-2.5 rounded-lg no-underline font-semibold hover:bg-accent-hover hover:-translate-y-0.5 transition-all">
						<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 127.14 96.36" width="18" height="18">
							<path fill="currentColor" d="M107.7,8.07A105.15,105.15,0,0,0,81.47,0a72.06,72.06,0,0,0-3.36,6.83A97.68,97.68,0,0,0,49,6.83,72.37,72.37,0,0,0,45.64,0,105.89,105.89,0,0,0,19.39,8.09C2.79,32.65-1.71,56.6.54,80.21h0A105.73,105.73,0,0,0,32.71,96.36,77.7,77.7,0,0,0,39.6,85.25a68.42,68.42,0,0,1-10.85-5.18c.91-.66,1.8-1.34,2.66-2a75.57,75.57,0,0,0,64.32,0c.87.71,1.76,1.39,2.66,2a68.68,68.68,0,0,1-10.87,5.19,77,77,0,0,0,6.89,11.1A105.25,105.25,0,0,0,126.6,80.22h0C129.24,52.84,122.09,29.11,107.7,8.07ZM42.45,65.69C36.18,65.69,31,60,31,53s5-12.74,11.43-12.74S54,46,53.89,53,48.84,65.69,42.45,65.69Zm42.24,0C78.41,65.69,73.25,60,73.25,53s5-12.74,11.44-12.74S96.23,46,96.12,53,91.08,65.69,84.69,65.69Z"/>
						</svg>
						Login with Discord
					</a>
				{/if}
			</div>
		</nav>

		<!-- Mobile nav -->
		<div class="flex md:hidden items-center justify-between">
			<a href="/" class="text-2xl font-bold text-accent tracking-tight hover:text-accent-hover transition-colors">EstMesh</a>
			<button
				onclick={() => mobileMenuOpen = !mobileMenuOpen}
				class="p-2 text-text-secondary hover:text-text-primary transition-colors"
				aria-label="Toggle menu"
			>
				{#if mobileMenuOpen}
					<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
					</svg>
				{:else}
					<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/>
					</svg>
				{/if}
			</button>
		</div>

		{#if mobileMenuOpen}
			<div class="md:hidden flex flex-col gap-3 pt-4">
				<!-- Search -->
				<div class="relative">
					<input
						type="text"
						placeholder="Search nodes or users..."
						bind:value={searchQuery}
						oninput={onSearchInput}
						onfocus={onSearchFocus}
						onblur={onSearchBlur}
						class="w-full py-2 px-4 pr-10 bg-bg-tertiary border border-border rounded-lg text-text-primary text-sm placeholder:text-text-muted focus:outline-none focus:border-accent transition-colors"
					/>
					<div class="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted">
						{#if searchLoading}
							<svg class="animate-spin w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
								<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
								<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
							</svg>
						{:else}
							<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
							</svg>
						{/if}
					</div>

					{#if showResults && (searchResults.nodes.length > 0 || searchResults.users.length > 0)}
						<div class="absolute top-full left-0 right-0 mt-2 bg-bg-secondary border border-border rounded-xl shadow-lg overflow-hidden z-50 text-left">
							{#if searchResults.users.length > 0}
								<div class="px-4 py-2 text-xs text-text-muted uppercase tracking-wide bg-bg-tertiary">Users</div>
								{#each searchResults.users as user}
									<a href="/user/{user.id}" onclick={() => mobileMenuOpen = false} class="flex items-center gap-3 px-4 py-3 hover:bg-bg-hover transition-colors no-underline border-b border-border last:border-b-0">
										<Avatar src={user.profile_pic} fallback={user.username} size="sm" />
										<span class="text-text-primary font-medium">{user.username}</span>
									</a>
								{/each}
							{/if}

							{#if searchResults.nodes.length > 0}
								<div class="px-4 py-2 text-xs text-text-muted uppercase tracking-wide bg-bg-tertiary">Nodes</div>
								{#each searchResults.nodes as node}
									<a href="/node/{node.id}" onclick={() => mobileMenuOpen = false} class="flex items-center gap-3 px-4 py-3 hover:bg-bg-hover transition-colors no-underline border-b border-border last:border-b-0">
										{#if node.device_image}
											<img src="/devices/{node.device_image}" alt="" class="w-8 h-8" />
										{/if}
										<div class="flex-1 min-w-0">
											<span class="text-text-primary font-medium block truncate">
												{node.long_name || node.short_name || `Node ${node.id}`}
											</span>
											{#if node.short_id}
												<span class="text-text-muted text-sm">{node.short_id}</span>
											{/if}
										</div>
									</a>
								{/each}
							{/if}
						</div>
					{:else if showResults && searchQuery.trim().length >= 2 && !searchLoading}
						<div class="absolute top-full left-0 right-0 mt-2 bg-bg-secondary border border-border rounded-xl shadow-lg overflow-hidden z-50 p-4 text-center text-text-secondary">
							No results found
						</div>
					{/if}
				</div>

				<!-- Nav links -->
				<div class="flex gap-2">
					<a href="/map" onclick={() => mobileMenuOpen = false} class="flex-1 text-center py-2.5 text-text-secondary hover:text-text-primary bg-bg-tertiary rounded-lg transition-colors no-underline">Map</a>
					<a href="/statistics" onclick={() => mobileMenuOpen = false} class="flex-1 text-center py-2.5 text-text-secondary hover:text-text-primary bg-bg-tertiary rounded-lg transition-colors no-underline">Statistics</a>
					<a href="https://wiki.estmesh.ee" target="_blank" class="flex-1 text-center py-2.5 text-text-secondary hover:text-text-primary bg-bg-tertiary rounded-lg transition-colors no-underline">WiKi</a>
				</div>

				<!-- User section -->
				{#if data.user}
					<div class="flex flex-col gap-2">
						{#if data.ownedNodes && data.ownedNodes.length > 0}
							<button
								onclick={() => { mqttModalOpen = true; mobileMenuOpen = false; }}
								class="text-sm px-3 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary hover:bg-bg-hover hover:border-accent transition-all"
							>
								MQTT Request
							</button>
						{/if}
						<div class="flex items-center gap-2">
							<a href="/user/{data.user.id}" onclick={() => mobileMenuOpen = false} class="flex-1 flex items-center gap-2 no-underline px-3 py-2.5 rounded-lg bg-bg-tertiary hover:bg-bg-hover transition-colors">
								<Avatar src={data.user.profile_pic} fallback={data.user.username} size="sm" border />
								<span class="text-text-primary font-medium">{data.user.username}</span>
							</a>
							<a href="/auth/logout" class="text-text-secondary no-underline px-4 py-2.5 rounded-lg text-sm bg-bg-tertiary hover:text-text-primary hover:bg-bg-hover transition-all">Logout</a>
						</div>
					</div>
				{:else}
					<a href="/auth/discord" class="flex items-center justify-center gap-2 bg-accent text-bg-primary px-5 py-2.5 rounded-lg no-underline font-semibold hover:bg-accent-hover transition-all">
						<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 127.14 96.36" width="18" height="18">
							<path fill="currentColor" d="M107.7,8.07A105.15,105.15,0,0,0,81.47,0a72.06,72.06,0,0,0-3.36,6.83A97.68,97.68,0,0,0,49,6.83,72.37,72.37,0,0,0,45.64,0,105.89,105.89,0,0,0,19.39,8.09C2.79,32.65-1.71,56.6.54,80.21h0A105.73,105.73,0,0,0,32.71,96.36,77.7,77.7,0,0,0,39.6,85.25a68.42,68.42,0,0,1-10.85-5.18c.91-.66,1.8-1.34,2.66-2a75.57,75.57,0,0,0,64.32,0c.87.71,1.76,1.39,2.66,2a68.68,68.68,0,0,1-10.87,5.19,77,77,0,0,0,6.89,11.1A105.25,105.25,0,0,0,126.6,80.22h0C129.24,52.84,122.09,29.11,107.7,8.07ZM42.45,65.69C36.18,65.69,31,60,31,53s5-12.74,11.43-12.74S54,46,53.89,53,48.84,65.69,42.45,65.69Zm42.24,0C78.41,65.69,73.25,60,73.25,53s5-12.74,11.44-12.74S96.23,46,96.12,53,91.08,65.69,84.69,65.69Z"/>
						</svg>
						Login with Discord
					</a>
				{/if}
			</div>
		{/if}
	</header>

	<main class="flex-1 min-h-0 overflow-auto p-4 md:p-8">
		{@render children()}
	</main>
</div>

{#if data.user && data.ownedNodes && data.ownedNodes.length > 0}
	<MqttRequestModal
		open={mqttModalOpen}
		onClose={() => mqttModalOpen = false}
		onSuccess={() => {}}
		ownedNodes={data.ownedNodes}
	/>
{/if}
