export function timeAgo(isoDate: string | null): string {
	if (!isoDate) return '';
	const now = new Date();
	const then = new Date(isoDate);
	const diffMs = now.getTime() - then.getTime();
	const diffMins = Math.floor(diffMs / 60000);
	const diffHours = Math.floor(diffMs / 3600000);
	const diffDays = Math.floor(diffMs / 86400000);

	if (diffMins < 1) return 'just now';
	if (diffMins < 60) return `${diffMins}m ago`;
	if (diffHours < 24) return `${diffHours}h ago`;
	return `${diffDays}d ago`;
}

export function timeAgoFromUnix(rxTime: number | null): string {
	if (!rxTime) return '';
	return timeAgo(new Date(rxTime * 1000).toISOString());
}

export function formatDate(isoDate: string | null): string {
	if (!isoDate) return 'Unknown';
	return new Date(isoDate).toLocaleString('en-US', {
		year: 'numeric',
		month: 'short',
		day: 'numeric',
		hour: '2-digit',
		minute: '2-digit'
	});
}

export function formatDateLong(isoDate: string): string {
	return new Date(isoDate).toLocaleDateString('en-US', {
		year: 'numeric',
		month: 'long',
		day: 'numeric'
	});
}

export function formatUptime(seconds: string | null): string {
	if (!seconds) return 'Unknown';
	const s = parseInt(seconds);
	const days = Math.floor(s / 86400);
	const hours = Math.floor((s % 86400) / 3600);
	const minutes = Math.floor((s % 3600) / 60);
	if (days > 0) return `${days}d ${hours}h ${minutes}m`;
	if (hours > 0) return `${hours}h ${minutes}m`;
	return `${minutes}m`;
}

export function formatTime(rxTime: number | null): string {
	if (!rxTime) return 'Unknown';
	const date = new Date(rxTime * 1000);
	return date.toLocaleString('en-US', {
		month: 'short',
		day: 'numeric',
		hour: '2-digit',
		minute: '2-digit'
	});
}
