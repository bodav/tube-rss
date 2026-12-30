<script lang="ts">
	import type { PageData } from './$types';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import AppShell from '#lib/components/AppShell.svelte';
	import Sidebar from '#lib/components/Sidebar.svelte';
	import ChipBar from '#lib/components/ChipBar.svelte';
	import VideoGrid from '#lib/components/VideoGrid.svelte';
	import { parseSelection, selectItems, type Selection } from '#lib/selection.ts';
	import { fromNow } from '#lib/format.ts';

	let { data }: { data: PageData } = $props();

	// Query params cannot be read while prerendering, so the static HTML is always Home.
	// Read them only after hydration so server and client markup match.
	let hydrated = $state(false);
	onMount(() => {
		hydrated = true;
	});
	const selection: Selection = $derived(
		hydrated ? parseSelection(page.url.searchParams) : { kind: 'home' }
	);
	const view = $derived(selectItems(selection, data.feedBundle, data.playlistBundle));
	const metadata = $derived(data.feedBundle.metadata);
</script>

<svelte:head>
	<title>{view.title === 'Home' ? 'TUBE RSS' : `${view.title} · TUBE RSS`}</title>
</svelte:head>

<AppShell status={`Updated ${fromNow(metadata.generatedAt)} from ${metadata.sourceCount} feeds`}>
	{#snippet sidebar(close)}
		<Sidebar
			feedBundle={data.feedBundle}
			playlistBundle={data.playlistBundle}
			{selection}
			onnavigate={close}
		/>
	{/snippet}

	{#if metadata.stale}
		<div class="cc-banner" role="status" aria-live="polite">
			Feed data is stale ({metadata.staleAgeHours}h old). Showing the latest successful refresh.
		</div>
	{/if}

	<div class="yt-view-head">
		<h1 class="yt-view-title">
			{#if view.titleHref}
				<a
					class="yt-view-title-link"
					href={view.titleHref}
					target="_blank"
					rel="noopener noreferrer"
				>
					{view.title}<span class="yt-external" aria-hidden="true">↗</span>
					<span class="sr-only">(opens on YouTube)</span>
				</a>
			{:else}
				{view.title}
			{/if}
		</h1>
		{#if view.subtitle}
			<p class="yt-view-subtitle">{view.subtitle}</p>
		{/if}
	</div>

	<ChipBar chips={view.chips} label={`Filter ${view.title}`} />

	<VideoGrid items={view.items} emptyMessage={view.emptyMessage} />
</AppShell>
