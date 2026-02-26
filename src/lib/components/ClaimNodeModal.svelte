<script lang="ts">
	let { open, nodeId, nodeName, onClose, onSuccess }: {
		open: boolean;
		nodeId: number;
		nodeName: string;
		onClose: () => void;
		onSuccess: () => void;
	} = $props();

	let claimCode = $state('');
	let claiming = $state(false);
	let claimError = $state('');
	let claimSuccess = $state(false);
	let sendingCode = $state(false);
	let codeSent = $state(false);

	async function requestVerificationCode() {
		sendingCode = true;
		claimError = '';
		try {
			const res = await fetch('/api/nodes/request-code', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ nodeId: String(nodeId) })
			});
			if (!res.ok) {
				const result = await res.json();
				claimError = result.error || 'Failed to send verification code';
			} else {
				codeSent = true;
			}
		} catch {
			claimError = 'Failed to contact server';
		}
		sendingCode = false;
	}

	async function claimNode() {
		if (claimCode.length !== 6) { claimError = 'Please enter the 6-digit code'; return; }
		claiming = true;
		claimError = '';
		try {
			const res = await fetch('/api/nodes/add', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ nodeId: String(nodeId), code: claimCode })
			});
			const result = await res.json();
			if (!res.ok) { claimError = result.error || 'Failed to claim node'; claiming = false; return; }
			claimSuccess = true;
		} catch { claimError = 'Something went wrong'; }
		claiming = false;
	}

	function handleDone() {
		onClose();
		onSuccess();
	}

	// Reset state and request verification code when modal opens
	$effect(() => {
		if (open) {
			claimCode = '';
			claimError = '';
			claimSuccess = false;
			codeSent = false;
			requestVerificationCode();
		}
	});
</script>

{#if open}
	<div
		class="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
		role="dialog"
		aria-modal="true"
		aria-labelledby="claim-modal-title"
	>
		<div class="bg-bg-secondary border border-border rounded-2xl w-full max-w-md p-4 sm:p-8 flex flex-col gap-5 shadow-xl">
			{#if claimSuccess}
				<div class="flex flex-col items-center gap-4 text-center">
					<div class="w-14 h-14 rounded-full bg-green-400/10 flex items-center justify-center">
						<svg class="w-7 h-7 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
						</svg>
					</div>
					<h2 class="text-xl font-bold text-text-primary m-0">Node claimed!</h2>
					<p class="text-text-secondary text-sm m-0">
						<strong>{nodeName}</strong> has been added to your profile.
					</p>
					<button
						onclick={handleDone}
						class="w-full py-2.5 bg-accent text-bg-primary rounded-lg font-semibold hover:bg-accent-hover transition-colors"
					>Done</button>
				</div>
			{:else}
				<div class="flex items-center gap-3">
					<div class="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center flex-shrink-0">
						<svg class="w-5 h-5 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
						</svg>
					</div>
					<div>
						<h2 id="claim-modal-title" class="text-xl font-bold text-text-primary m-0">Claim this node</h2>
						<p class="text-text-muted text-xs m-0">{nodeName}</p>
					</div>
				</div>

				<p class="text-text-secondary text-sm m-0 leading-relaxed">
					{#if sendingCode}
						Sending verification code to your node…
					{:else if codeSent}
						A verification code has been sent to your node via Meshtastic. Enter the code below.
					{:else}
						To verify ownership, you will receive a direct message from TPT over Meshtastic.
						Enter the code it displays below.
					{/if}
				</p>

				<div class="flex flex-col gap-2">
					<label for="claim-code" class="text-text-secondary text-sm font-medium">Verification code</label>
					<input
						id="claim-code"
						type="text"
						inputmode="numeric"
						maxlength="6"
						placeholder="000000"
						bind:value={claimCode}
						onkeydown={(e) => e.key === 'Enter' && claimNode()}
						class="bg-bg-tertiary border border-border rounded-lg px-4 py-3 text-text-primary text-center text-2xl tracking-[0.5em] font-mono placeholder:text-text-muted placeholder:tracking-normal focus:outline-none focus:border-accent transition-colors"
					/>
				</div>

				{#if claimError}
					<p class="text-red-400 text-sm text-center m-0">{claimError}</p>
				{/if}

				<div class="flex flex-col gap-2">
					<button
						onclick={claimNode}
						disabled={claiming}
						class="w-full py-2.5 bg-accent text-bg-primary rounded-lg font-semibold hover:bg-accent-hover disabled:opacity-50 transition-colors"
					>
						{claiming ? 'Verifying…' : 'Claim Node'}
					</button>
					<button
						onclick={onClose}
						disabled={claiming}
						class="w-full py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary text-sm hover:bg-bg-hover transition-all"
					>
						Cancel
					</button>
				</div>
			{/if}
		</div>
	</div>
{/if}
