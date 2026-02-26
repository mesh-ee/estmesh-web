<script lang="ts">
	import { Chart, LineController, LineElement, PointElement, LinearScale, TimeScale, Filler, Tooltip } from 'chart.js';
	import 'chartjs-adapter-date-fns';

	Chart.register(LineController, LineElement, PointElement, LinearScale, TimeScale, Filler, Tooltip);

	let { fetchUrl, label, unit, onClose }: {
		fetchUrl: string;
		label: string;
		unit: string;
		onClose: () => void;
	} = $props();

	let canvas: HTMLCanvasElement;
	let chart: Chart | null = null;
	let loading = $state(true);
	let error = $state('');

	$effect(() => {
		loadData();
		return () => {
			chart?.destroy();
			chart = null;
		};
	});

	async function loadData() {
		loading = true;
		error = '';
		try {
			const res = await fetch(fetchUrl);
			if (!res.ok) { error = 'Failed to load data'; loading = false; return; }
			const data: Array<{ time: string; value: number }> = await res.json();

			if (data.length === 0) { error = 'No historical data available'; loading = false; return; }

			chart?.destroy();
			chart = new Chart(canvas, {
				type: 'line',
				data: {
					labels: data.map(d => new Date(d.time)),
					datasets: [{
						data: data.map(d => d.value),
						borderColor: '#67EA94',
						backgroundColor: 'rgba(103, 234, 148, 0.1)',
						borderWidth: 2,
						pointRadius: 0,
						pointHitRadius: 10,
						pointHoverRadius: 4,
						pointHoverBackgroundColor: '#67EA94',
						fill: true,
						tension: 0.3
					}]
				},
				options: {
					responsive: true,
					maintainAspectRatio: false,
					interaction: {
						intersect: false,
						mode: 'index'
					},
					plugins: {
						tooltip: {
							backgroundColor: '#1a1a1a',
							borderColor: '#333',
							borderWidth: 1,
							titleColor: '#a0a0a0',
							bodyColor: '#ffffff',
							padding: 10,
							displayColors: false,
							callbacks: {
								title: (items) => {
									const x = items[0]?.parsed?.x;
									if (x == null) return '';
									return new Date(x).toLocaleString();
								},
								label: (item) => `${item.parsed.y}${unit}`
							}
						}
					},
					scales: {
						x: {
							type: 'time',
							ticks: { color: '#666', maxTicksLimit: 6 },
							grid: { color: 'rgba(51, 51, 51, 0.5)' },
							border: { color: '#333' }
						},
						y: {
							ticks: {
								color: '#666',
								callback: (value) => `${value}${unit}`
							},
							grid: { color: 'rgba(51, 51, 51, 0.5)' },
							border: { color: '#333' }
						}
					}
				}
			});
		} catch {
			error = 'Failed to load data';
		}
		loading = false;
	}
</script>

<div
	class="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
	role="dialog"
	aria-modal="true"
	tabindex="-1"
	onclick={(e) => { if (e.target === e.currentTarget) onClose(); }}
	onkeydown={(e) => { if (e.key === 'Escape') onClose(); }}
>
	<div class="bg-bg-secondary border border-border rounded-2xl w-full max-w-2xl p-8 flex flex-col gap-5 shadow-xl">
		<div class="flex justify-between items-center">
			<h2 class="text-xl font-bold text-text-primary m-0">{label} History</h2>
			<button
				onclick={onClose}
				aria-label="Close"
				class="w-8 h-8 flex items-center justify-center rounded-lg bg-bg-tertiary text-text-muted hover:text-text-primary hover:bg-bg-hover transition-colors"
			>
				<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
				</svg>
			</button>
		</div>

		<div class="h-72 relative">
			{#if loading}
				<div class="absolute inset-0 flex items-center justify-center">
					<span class="text-text-muted text-sm">Loading...</span>
				</div>
			{/if}
			{#if error}
				<div class="absolute inset-0 flex items-center justify-center">
					<span class="text-text-muted text-sm">{error}</span>
				</div>
			{/if}
			<canvas bind:this={canvas} class={loading || error ? 'opacity-0' : 'opacity-100'}></canvas>
		</div>
	</div>
</div>
