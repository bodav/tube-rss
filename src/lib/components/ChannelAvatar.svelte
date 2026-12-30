<script lang="ts">
	import { hueFor, initialOf } from '#lib/format.ts';

	let { name, src, size = 'md' }: { name: string; src?: string; size?: 'sm' | 'md' } = $props();

	let failed = $state(false);
	const showImage = $derived(!!src && !failed);
</script>

<span
	class={['yt-avatar', { 'yt-avatar-sm': size === 'sm', 'has-image': showImage }]}
	style:--hue={hueFor(name)}
	aria-hidden="true"
>
	{#if showImage}
		<img
			{src}
			alt=""
			loading="lazy"
			decoding="async"
			referrerpolicy="no-referrer"
			onerror={() => (failed = true)}
		/>
	{:else}
		{initialOf(name)}
	{/if}
</span>
