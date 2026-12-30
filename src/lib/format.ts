import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

export function formatViewCount(count: number | null | undefined): string | null {
	if (count === null || count === undefined || Number.isNaN(count)) return null;
	if (count < 1000) return `${count} views`;
	if (count < 1_000_000) return `${(count / 1000).toFixed(count >= 100_000 ? 0 : 1)}K views`;
	return `${(count / 1_000_000).toFixed(count >= 10_000_000 ? 0 : 1)}M views`;
}

export function fromNow(date: string): string {
	return dayjs(date).fromNow();
}

/** Stable hue (0-359) derived from a string, for avatar badges. */
export function hueFor(text: string): number {
	let hash = 0;
	for (const ch of text) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
	return Math.abs(hash) % 360;
}

export function initialOf(text: string): string {
	return (text.trim()[0] ?? '?').toUpperCase();
}
