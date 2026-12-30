<script lang="ts">
	import { resolve } from '$app/paths';
	import { SvelteSet } from 'svelte/reactivity';
	import type { GeneratedFeedBundle, PlaylistBundle } from '#lib/types/feeds.ts';
	import { selectionQuery, uniqueChannels, type Selection } from '#lib/selection.ts';
	import ChannelAvatar from './ChannelAvatar.svelte';

	let {
		feedBundle,
		playlistBundle,
		selection,
		onnavigate
	}: {
		feedBundle: GeneratedFeedBundle;
		playlistBundle: PlaylistBundle;
		selection: Selection;
		onnavigate?: () => void;
	} = $props();

	const collapsed = new SvelteSet<string>();
	const categories = $derived([...feedBundle.categories].sort((a, b) => a.order - b.order));
	const collections = $derived([...playlistBundle.channels].sort((a, b) => a.order - b.order));

	const href = (s: Selection) => `${resolve('/')}${selectionQuery(s)}`;

	function toggle(id: string) {
		if (collapsed.has(id)) collapsed.delete(id);
		else collapsed.add(id);
	}

	function isActive(kind: Selection['kind'], id: string) {
		return selection.kind === kind && 'id' in selection && selection.id === id;
	}

	function isOpen(id: string) {
		return !collapsed.has(id);
	}
</script>

<nav class="yt-sidebar" aria-label="Channels">
	<ul class="yt-side-list">
		<li>
			<a
				class={['yt-side-item', { 'is-active': selection.kind === 'home' }]}
				href={resolve('/')}
				aria-current={selection.kind === 'home' ? 'page' : undefined}
				onclick={onnavigate}
			>
				<span class="yt-side-icon" aria-hidden="true">⌂</span>
				<span class="yt-side-label">Home</span>
			</a>
		</li>
	</ul>

	{#if collections.length > 0}
		<h2 class="yt-side-heading">Collections</h2>
		<ul class="yt-side-list">
			{#each collections as collection (collection.id)}
				<li>
					<a
						class={['yt-side-item', { 'is-active': isActive('collection', collection.id) }]}
						href={href({ kind: 'collection', id: collection.id })}
						aria-current={isActive('collection', collection.id) ? 'page' : undefined}
						onclick={onnavigate}
					>
						<ChannelAvatar name={collection.title} src={collection.thumbnail} size="sm" />
						<span class="yt-side-label">{collection.title}</span>
						<span class="yt-side-count">{collection.playlists.length}</span>
					</a>
				</li>
			{/each}
		</ul>
	{/if}

	<h2 class="yt-side-heading">Categories</h2>
	{#each categories as category (category.id)}
		<div class="yt-side-group">
			<div class="yt-side-group-head">
				<a
					class={[
						'yt-side-item',
						'yt-side-category',
						{ 'is-active': isActive('category', category.id) }
					]}
					href={href({ kind: 'category', id: category.id })}
					aria-current={isActive('category', category.id) ? 'page' : undefined}
					onclick={onnavigate}
				>
					<span class="yt-side-label">{category.label}</span>
				</a>
				<button
					type="button"
					class={['yt-side-toggle', { 'is-open': isOpen(category.id) }]}
					aria-expanded={isOpen(category.id)}
					aria-controls={`side-${category.id}`}
					aria-label={`${isOpen(category.id) ? 'Collapse' : 'Expand'} ${category.label}`}
					onclick={() => toggle(category.id)}
				>
					<span aria-hidden="true">›</span>
				</button>
			</div>
			<ul class="yt-side-list" id={`side-${category.id}`} hidden={!isOpen(category.id)}>
				{#each uniqueChannels(category.channels) as channel (channel.id)}
					<li>
						<a
							class={['yt-side-item', { 'is-active': isActive('channel', channel.id) }]}
							href={href({ kind: 'channel', id: channel.id })}
							aria-current={isActive('channel', channel.id) ? 'page' : undefined}
							onclick={onnavigate}
						>
							<ChannelAvatar name={channel.title} src={channel.thumbnail} size="sm" />
							<span class="yt-side-label">{channel.title}</span>
						</a>
					</li>
				{/each}
			</ul>
		</div>
	{/each}
</nav>
