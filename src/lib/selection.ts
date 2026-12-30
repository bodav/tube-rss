import type {
	FeedChannel,
	FeedItem,
	FeedMetadata,
	GeneratedFeedBundle,
	PlaylistBundle
} from '#lib/types/feeds.ts';

export type Selection =
	| { kind: 'home' }
	| { kind: 'category'; id: string }
	| { kind: 'channel'; id: string }
	| { kind: 'collection'; id: string; season?: string };

export interface Chip {
	label: string;
	query: string;
	active: boolean;
}

export interface GridItem {
	item: FeedItem;
	badge?: string;
	avatar?: string;
}

export interface SelectionView {
	title: string;
	/** Where the title links to on YouTube, if anywhere. */
	titleHref?: string;
	subtitle?: string;
	items: GridItem[];
	chips: Chip[];
	emptyMessage: string;
}

const emptyMetadata = (): FeedMetadata => ({
	generatedAt: new Date(0).toISOString(),
	sourceCount: 0,
	failedSources: [],
	staleAfterHours: 36,
	staleAgeHours: 0,
	stale: false
});

export const emptyFeedBundle = (): GeneratedFeedBundle => ({
	metadata: emptyMetadata(),
	categories: []
});

export const emptyPlaylistBundle = (): PlaylistBundle => ({
	metadata: emptyMetadata(),
	channels: []
});

/** Query string (with leading `?`) for a selection; empty string for home. */
export function selectionQuery(selection: Selection): string {
	const params = new URLSearchParams();
	switch (selection.kind) {
		case 'home':
			return '';
		case 'category':
			params.set('category', selection.id);
			break;
		case 'channel':
			params.set('channel', selection.id);
			break;
		case 'collection':
			params.set('collection', selection.id);
			if (selection.season) params.set('season', selection.season);
			break;
	}
	return `?${params.toString()}`;
}

/**
 * YouTube URL for a feed source id: upload playlists ("UU…" / "UULF…") map to their channel
 * ("UC…"), other playlist ids to the playlist page.
 */
export function youtubeUrlForSource(sourceId: string): string | undefined {
	if (/^UC[\w-]{22}$/.test(sourceId)) return `https://www.youtube.com/channel/${sourceId}`;
	const upload = /^UU(?:LF)?([\w-]{22})$/.exec(sourceId);
	if (upload) return `https://www.youtube.com/channel/UC${upload[1]}`;
	if (/^(PL|OL)[\w-]+$/.test(sourceId)) return `https://www.youtube.com/playlist?list=${sourceId}`;
	return undefined;
}

export function parseSelection(params: Pick<URLSearchParams, 'get'>): Selection {
	const collection = params.get('collection');
	if (collection) {
		const season = params.get('season') || undefined;
		return season
			? { kind: 'collection', id: collection, season }
			: { kind: 'collection', id: collection };
	}
	const channel = params.get('channel');
	if (channel) return { kind: 'channel', id: channel };
	const category = params.get('category');
	if (category) return { kind: 'category', id: category };
	return { kind: 'home' };
}

export function uniqueChannels<T extends { id: string }>(channels: T[]): T[] {
	const seen = new Set<string>();
	return channels.filter((channel) => {
		if (seen.has(channel.id)) return false;
		seen.add(channel.id);
		return true;
	});
}

function dedupeAndSort(items: FeedItem[]): FeedItem[] {
	const seen = new Set<string>();
	return items
		.filter((item) => {
			if (seen.has(item.videoId)) return false;
			seen.add(item.videoId);
			return true;
		})
		.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

/** Every feed item across all categories, deduped by video id, newest first. */
export function allFeedItems(bundle: GeneratedFeedBundle): FeedItem[] {
	return dedupeAndSort(
		bundle.categories.flatMap((category) => category.channels.flatMap((channel) => channel.items))
	);
}

export function findChannel(
	bundle: GeneratedFeedBundle,
	channelId: string
): { channel: FeedChannel; categoryId: string } | undefined {
	for (const category of bundle.categories) {
		const channel = category.channels.find((ch) => ch.id === channelId);
		if (channel) return { channel, categoryId: category.id };
	}
	return undefined;
}

/** The category that should be shown as active/expanded for a selection. */
export function activeCategoryId(
	selection: Selection,
	bundle: GeneratedFeedBundle
): string | undefined {
	if (selection.kind === 'category') return selection.id;
	if (selection.kind === 'channel') return findChannel(bundle, selection.id)?.categoryId;
	return undefined;
}

/** Avatar per feed URL, so each video can show its channel's picture. */
function avatarsBySource(bundle: GeneratedFeedBundle): Map<string, string> {
	const avatars = new Map<string, string>();
	for (const category of bundle.categories) {
		for (const channel of category.channels) {
			if (channel.thumbnail) avatars.set(channel.feedUrl, channel.thumbnail);
		}
	}
	return avatars;
}

function categoryChips(
	bundle: GeneratedFeedBundle,
	categoryId: string,
	activeChannelId?: string
): Chip[] {
	const category = bundle.categories.find((c) => c.id === categoryId);
	if (!category) return [];
	return [
		{
			label: 'All',
			query: selectionQuery({ kind: 'category', id: category.id }),
			active: !activeChannelId
		},
		...uniqueChannels(category.channels).map((channel) => ({
			label: channel.title,
			query: selectionQuery({ kind: 'channel', id: channel.id }),
			active: channel.id === activeChannelId
		}))
	];
}

export function selectItems(
	selection: Selection,
	feedBundle: GeneratedFeedBundle,
	playlistBundle: PlaylistBundle
): SelectionView {
	const avatars = avatarsBySource(feedBundle);
	const toGrid = (items: FeedItem[]): GridItem[] =>
		items.map((item) => ({ item, avatar: avatars.get(item.sourceUrl) }));

	switch (selection.kind) {
		case 'home': {
			const items = allFeedItems(feedBundle);
			return {
				title: 'Home',
				subtitle: `${items.length} latest videos`,
				items: toGrid(items),
				chips: [],
				emptyMessage: 'No videos yet. Run feed ingestion to generate static/data/feeds.json.'
			};
		}
		case 'category': {
			const category = feedBundle.categories.find((c) => c.id === selection.id);
			if (!category) {
				return {
					title: 'Category not found',
					items: [],
					chips: [],
					emptyMessage: `There is no category called "${selection.id}".`
				};
			}
			const items = dedupeAndSort(category.channels.flatMap((channel) => channel.items));
			return {
				title: category.label,
				subtitle: `${items.length} videos from ${uniqueChannels(category.channels).length} channels`,
				items: toGrid(items),
				chips: categoryChips(feedBundle, category.id),
				emptyMessage: 'No videos in this category yet.'
			};
		}
		case 'channel': {
			const found = findChannel(feedBundle, selection.id);
			if (!found) {
				return {
					title: 'Channel not found',
					items: [],
					chips: [],
					emptyMessage: 'This channel is not part of any configured feed.'
				};
			}
			const items = dedupeAndSort(found.channel.items);
			return {
				title: found.channel.title,
				titleHref: youtubeUrlForSource(found.channel.id),
				subtitle: `${items.length} videos`,
				items: toGrid(items),
				chips: categoryChips(feedBundle, found.categoryId, found.channel.id),
				emptyMessage: 'No videos in this channel yet.'
			};
		}
		case 'collection': {
			const collection = playlistBundle.channels.find((c) => c.id === selection.id);
			if (!collection) {
				return {
					title: 'Collection not found',
					items: [],
					chips: [],
					emptyMessage: `There is no collection called "${selection.id}".`
				};
			}
			const season = selection.season
				? collection.playlists.find((p) => p.id === selection.season)
				: undefined;
			const playlists = season ? [season] : collection.playlists;
			const items = playlists.flatMap((playlist) =>
				playlist.items.map((item) => ({
					item,
					badge: playlist.title,
					avatar: collection.thumbnail || undefined
				}))
			);
			const chips: Chip[] = [
				{
					label: 'All',
					query: selectionQuery({ kind: 'collection', id: collection.id }),
					active: !season
				},
				...collection.playlists.map((playlist) => ({
					label: playlist.title,
					query: selectionQuery({ kind: 'collection', id: collection.id, season: playlist.id }),
					active: playlist.id === season?.id
				}))
			];
			return {
				title: season ? `${collection.title} · ${season.title}` : collection.title,
				titleHref: season ? youtubeUrlForSource(season.id) : undefined,
				subtitle: season
					? `${items.length} episodes`
					: `${items.length} episodes across ${collection.playlists.length} seasons`,
				items,
				chips,
				emptyMessage: 'No episodes yet.'
			};
		}
	}
}
