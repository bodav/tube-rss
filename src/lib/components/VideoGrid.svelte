<script lang="ts">
	import type { GridItem } from '#lib/selection.ts';
	import VideoCard from './VideoCard.svelte';

	let { items, emptyMessage }: { items: GridItem[]; emptyMessage: string } = $props();
</script>

{#if items.length === 0}
	<section class="cc-empty">
		<p>{emptyMessage}</p>
	</section>
{:else}
	<div class="yt-grid">
		{#each items as { item, badge, avatar } (item.videoId)}
			<VideoCard {item} {badge} {avatar} />
		{/each}
	</div>
{/if}
