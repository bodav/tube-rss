import { describe, it, expect } from 'vitest';
import { channelIdFromSourceId, parseChannelAvatar } from '../scripts/feed-ingest.mjs';

describe('channelIdFromSourceId', () => {
	it('maps upload playlists to channel ids', () => {
		expect(channelIdFromSourceId('UULFASM0cgfkJxQ1ICmRilfHLw')).toBe('UCASM0cgfkJxQ1ICmRilfHLw');
		expect(channelIdFromSourceId('UUASM0cgfkJxQ1ICmRilfHLw')).toBe('UCASM0cgfkJxQ1ICmRilfHLw');
		expect(channelIdFromSourceId('UCASM0cgfkJxQ1ICmRilfHLw')).toBe('UCASM0cgfkJxQ1ICmRilfHLw');
	});

	it('returns null for other playlists', () => {
		expect(channelIdFromSourceId('PL3nVK6mXS9QrkkU4kLw38l4lW10HmlTeV')).toBeNull();
		expect(channelIdFromSourceId('unknown-source')).toBeNull();
	});
});

describe('parseChannelAvatar', () => {
	it('extracts and resizes the og:image avatar', () => {
		const html =
			'<meta property="og:image" content="https://yt3.googleusercontent.com/abc=s900-c-k-c0x00ffffff-no-rj">';
		expect(parseChannelAvatar(html)).toBe(
			'https://yt3.googleusercontent.com/abc=s88-c-k-c0x00ffffff-no-rj'
		);
	});

	it('ignores missing or non-YouTube images', () => {
		expect(parseChannelAvatar('<html></html>')).toBeNull();
		expect(
			parseChannelAvatar('<meta property="og:image" content="https://example.com/x.png">')
		).toBeNull();
	});
});
