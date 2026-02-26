<script lang="ts">
	import { timeAgoFromUnix, formatTime } from '$lib/utils/time';

	let { message }: {
		message: {
			from_node_id: number;
			from_node_name: string;
			device_image: string | null;
			via_mqtt: boolean;
			rx_time: number | null;
			text: string | null;
			rx_rssi: number | null;
			rx_snr: number | null;
			emoji: string | null;
			original_text: string | null;
			original_node_name: string | null;
			receiver_long_name?: string;
		};
	} = $props();
	const isReaction = $derived(message.emoji !== null);
	const isReply = $derived(!isReaction && message.original_text !== null);
</script>

<div class="py-3 px-4 bg-bg-tertiary rounded-lg">
	<div class="flex items-center gap-2 mb-2">
		{#if message.device_image}
			<img
				src="/devices/{message.device_image}"
				alt="Device"
				class="w-5 h-5 flex-shrink-0"
			/>
		{/if}
		<a href="/node/{message.from_node_id}" class="text-accent font-medium text-sm hover:underline">
			{message.from_node_name}
		</a>
		{#if message.via_mqtt}
			<span class="text-xs bg-accent/20 text-accent px-1.5 py-0.5 rounded">MQTT</span>
		{/if}
		<span class="text-text-muted text-xs ml-auto" title={formatTime(message.rx_time)}>
			{timeAgoFromUnix(message.rx_time)}
		</span>
	</div>

	{#if isReaction}
		<div class="flex items-center gap-2">
			<span class="text-2xl leading-none">{message.emoji}</span>
			{#if message.original_text}
				<span class="text-text-muted text-xs italic truncate">→ "{message.original_text}"</span>
				{#if message.original_node_name}
					<span class="text-text-muted text-xs flex-shrink-0">— {message.original_node_name}</span>
				{/if}
			{/if}
		</div>
	{:else}
		{#if isReply && message.original_text}
			<div class="border-l-2 border-accent/40 pl-2 mb-2">
				<p class="text-text-muted text-xs italic truncate">{message.original_text}</p>
				{#if message.original_node_name}
					<span class="text-text-muted text-xs">— {message.original_node_name}</span>
				{/if}
			</div>
		{/if}
		<p class="text-text-primary text-sm m-0 break-words">
			{message.text || '[No text]'}
		</p>
		{#if !message.via_mqtt && (message.rx_rssi !== null || message.rx_snr !== null)}
			<div class="flex gap-3 mt-2 text-xs text-text-muted">
				{#if message.rx_rssi !== null}
					<span>RSSI: {message.rx_rssi} dBm</span>
				{/if}
				{#if message.rx_snr !== null}
					<span>SNR: {message.rx_snr} dB</span>
				{/if}
				{#if message.receiver_long_name !== undefined}
					<span>Received by: {message.receiver_long_name}</span>
				{/if}
			</div>
		{/if}
	{/if}
</div>
