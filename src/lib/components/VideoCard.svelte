<script lang="ts">
	import type { FeedItem } from '#lib/types/feeds.ts';
	import { formatViewCount, fromNow } from '#lib/format.ts';
	import ChannelAvatar from './ChannelAvatar.svelte';

	let { item, badge, avatar }: { item: FeedItem; badge?: string; avatar?: string } = $props();

	const meta = $derived(
		[formatViewCount(item.viewCount), fromNow(item.publishedAt)].filter(Boolean).join(' · ')
	);
</script>

<article class="yt-card">
	<a class="yt-card-link" href={item.link} target="_blank" rel="noopener noreferrer">
		<div class="yt-thumb-wrap">
			<img class="yt-thumb" src={item.thumbnail} alt="" loading="lazy" decoding="async" />
			{#if badge}
				<span class="yt-badge">{badge}</span>
			{/if}
		</div>
		<div class="yt-card-body">
			<ChannelAvatar name={item.channelTitle} src={avatar} />
			<div class="yt-card-text">
				<h3 class="yt-card-title" title={item.title}>{item.title}</h3>
				<p class="yt-card-channel">{item.channelTitle}</p>
				<p class="yt-card-meta">{meta}</p>
			</div>
		</div>
	</a>
</article>
