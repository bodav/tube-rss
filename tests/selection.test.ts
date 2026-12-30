import { describe, it, expect } from 'vitest';
import {
	allFeedItems,
	emptyFeedBundle,
	emptyPlaylistBundle,
	parseSelection,
	selectItems,
	selectionQuery,
	uniqueChannels,
	youtubeUrlForSource
} from '../src/lib/selection.ts';
import type { FeedItem, GeneratedFeedBundle, PlaylistBundle } from '../src/lib/types/feeds.ts';

const item = (videoId: string, publishedAt: string, channelTitle = 'Chan'): FeedItem => ({
	videoId,
	title: `Video ${videoId}`,
	publishedAt,
	thumbnail: '',
	channelTitle,
	viewCount: null,
	link: `https://youtube.com/watch?v=${videoId}`,
	sourceUrl: ''
});

const a1 = item('a1', '2026-01-03T00:00:00Z', 'A');
const a2 = item('a2', '2026-01-01T00:00:00Z', 'A');
const b1 = { ...item('b1', '2026-01-02T00:00:00Z', 'B'), sourceUrl: 'feed-b' };
const c1 = item('c1', '2026-01-04T00:00:00Z', 'C');

const feedBundle: GeneratedFeedBundle = {
	...emptyFeedBundle(),
	categories: [
		{
			id: 'history',
			label: 'History',
			order: 1,
			channels: [
				{ id: 'A', title: 'A', feedUrl: '', items: [a1, a2] },
				{ id: 'B', title: 'B', thumbnail: 'https://img/b', feedUrl: 'feed-b', items: [b1] },
				{ id: 'A', title: 'A', feedUrl: '', items: [a1, a2] }
			],
			items: []
		},
		{
			id: 'tech',
			label: 'Tech',
			order: 2,
			channels: [{ id: 'C', title: 'C', feedUrl: '', items: [c1, b1] }],
			items: []
		}
	]
};

const playlistBundle: PlaylistBundle = {
	...emptyPlaylistBundle(),
	channels: [
		{
			id: 'timeteam',
			title: 'Time Team',
			thumbnail: '',
			order: 1,
			playlists: [
				{ id: 's1', url: '', title: 'Series 1', items: [item('t1', '1994-01-01T00:00:00Z')] },
				{
					id: 's2',
					url: '',
					title: 'Series 2',
					items: [item('t2', '1995-01-01T00:00:00Z'), item('t3', '1995-01-08T00:00:00Z')]
				}
			]
		}
	]
};

const ids = (view: ReturnType<typeof selectItems>) => view.items.map((g) => g.item.videoId);

describe('parseSelection', () => {
	it('parses each kind', () => {
		expect(parseSelection(new URLSearchParams(''))).toEqual({ kind: 'home' });
		expect(parseSelection(new URLSearchParams('category=history'))).toEqual({
			kind: 'category',
			id: 'history'
		});
		expect(parseSelection(new URLSearchParams('channel=A'))).toEqual({ kind: 'channel', id: 'A' });
		expect(parseSelection(new URLSearchParams('collection=timeteam'))).toEqual({
			kind: 'collection',
			id: 'timeteam'
		});
		expect(parseSelection(new URLSearchParams('collection=timeteam&season=s2'))).toEqual({
			kind: 'collection',
			id: 'timeteam',
			season: 's2'
		});
	});

	it('falls back to home for unknown or empty params', () => {
		expect(parseSelection(new URLSearchParams('foo=bar&category='))).toEqual({ kind: 'home' });
	});

	it('round-trips with selectionQuery', () => {
		const s = { kind: 'collection', id: 'timeteam', season: 's2' } as const;
		expect(parseSelection(new URLSearchParams(selectionQuery(s)))).toEqual(s);
		expect(selectionQuery({ kind: 'home' })).toBe('');
	});
});

describe('allFeedItems / uniqueChannels', () => {
	it('dedupes by video id and sorts newest first', () => {
		expect(allFeedItems(feedBundle).map((i) => i.videoId)).toEqual(['c1', 'a1', 'b1', 'a2']);
	});

	it('dedupes channels by id', () => {
		expect(uniqueChannels(feedBundle.categories[0].channels).map((c) => c.id)).toEqual(['A', 'B']);
	});
});

describe('selectItems', () => {
	it('home shows everything without chips', () => {
		const view = selectItems({ kind: 'home' }, feedBundle, playlistBundle);
		expect(view.title).toBe('Home');
		expect(ids(view)).toEqual(['c1', 'a1', 'b1', 'a2']);
		expect(view.chips).toEqual([]);
	});

	it('category shows its items and channel chips', () => {
		const view = selectItems({ kind: 'category', id: 'history' }, feedBundle, playlistBundle);
		expect(view.title).toBe('History');
		expect(ids(view)).toEqual(['a1', 'b1', 'a2']);
		expect(view.chips.map((c) => [c.label, c.active])).toEqual([
			['All', true],
			['A', false],
			['B', false]
		]);
	});

	it('channel shows only that channel with its category chips', () => {
		const view = selectItems({ kind: 'channel', id: 'B' }, feedBundle, playlistBundle);
		expect(view.title).toBe('B');
		expect(ids(view)).toEqual(['b1']);
		expect(view.chips.find((c) => c.active)?.label).toBe('B');
	});

	it('attaches channel avatars to items by feed url', () => {
		const view = selectItems({ kind: 'category', id: 'history' }, feedBundle, playlistBundle);
		expect(view.items.map((g) => [g.item.videoId, g.avatar])).toEqual([
			['a1', undefined],
			['b1', 'https://img/b'],
			['a2', undefined]
		]);
	});

	it('collection shows all seasons in order with season badges', () => {
		const view = selectItems({ kind: 'collection', id: 'timeteam' }, feedBundle, playlistBundle);
		expect(ids(view)).toEqual(['t1', 't2', 't3']);
		expect(view.items.map((g) => g.badge)).toEqual(['Series 1', 'Series 2', 'Series 2']);
		expect(view.chips.map((c) => c.label)).toEqual(['All', 'Series 1', 'Series 2']);
	});

	it('collection season filters to one season', () => {
		const view = selectItems(
			{ kind: 'collection', id: 'timeteam', season: 's2' },
			feedBundle,
			playlistBundle
		);
		expect(view.title).toBe('Time Team · Series 2');
		expect(ids(view)).toEqual(['t2', 't3']);
		expect(view.chips.find((c) => c.active)?.label).toBe('Series 2');
	});

	it('unknown ids yield an empty view', () => {
		for (const s of [
			{ kind: 'category', id: 'nope' },
			{ kind: 'channel', id: 'nope' },
			{ kind: 'collection', id: 'nope' }
		] as const) {
			const view = selectItems(s, feedBundle, playlistBundle);
			expect(view.items).toEqual([]);
			expect(view.title).toMatch(/not found/);
		}
	});
});

describe('youtubeUrlForSource', () => {
	it('links upload playlists to the channel and other playlists to the playlist', () => {
		expect(youtubeUrlForSource('UULFGZIhR2MNxu5nNQrzmtfYxg')).toBe(
			'https://www.youtube.com/channel/UCGZIhR2MNxu5nNQrzmtfYxg'
		);
		expect(youtubeUrlForSource('PL3nVK6mXS9QrkkU4kLw38l4lW10HmlTeV')).toBe(
			'https://www.youtube.com/playlist?list=PL3nVK6mXS9QrkkU4kLw38l4lW10HmlTeV'
		);
		expect(youtubeUrlForSource('unknown-source')).toBeUndefined();
	});

	it('is set as the title link for channels and single seasons only', () => {
		expect(selectItems({ kind: 'home' }, feedBundle, playlistBundle).titleHref).toBeUndefined();
		expect(
			selectItems({ kind: 'category', id: 'history' }, feedBundle, playlistBundle).titleHref
		).toBeUndefined();
		expect(
			selectItems({ kind: 'collection', id: 'timeteam' }, feedBundle, playlistBundle).titleHref
		).toBeUndefined();
	});
});
