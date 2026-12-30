import type { PageLoad } from './$types';
import { loadFeedBundle, loadPlaylistBundle } from '#lib/data.ts';

export const prerender = true;

export const load: PageLoad = async ({ fetch }) => {
	const [feedBundle, playlistBundle] = await Promise.all([
		loadFeedBundle(fetch),
		loadPlaylistBundle(fetch)
	]);
	return { feedBundle, playlistBundle };
};
