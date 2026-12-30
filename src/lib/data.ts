import { asset } from '$app/paths';
import type { GeneratedFeedBundle, PlaylistBundle } from '#lib/types/feeds.ts';
import { emptyFeedBundle, emptyPlaylistBundle } from '#lib/selection.ts';

type Fetch = typeof fetch;

async function loadJson<T>(fetch: Fetch, url: string, fallback: () => T): Promise<T> {
	try {
		const response = await fetch(url);
		if (!response.ok) return fallback();
		return (await response.json()) as T;
	} catch {
		return fallback();
	}
}

export const loadFeedBundle = (fetch: Fetch) =>
	loadJson<GeneratedFeedBundle>(fetch, asset('data/feeds.json'), emptyFeedBundle);

export const loadPlaylistBundle = (fetch: Fetch) =>
	loadJson<PlaylistBundle>(fetch, asset('data/channels.json'), emptyPlaylistBundle);
