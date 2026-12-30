<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Chip } from '#lib/selection.ts';

	let { chips, label }: { chips: Chip[]; label: string } = $props();
</script>

{#if chips.length > 0}
	<nav class="yt-chips" aria-label={label}>
		{#each chips as chip (chip.query)}
			<a
				class={['yt-chip', { 'is-active': chip.active }]}
				href={`${resolve('/')}${chip.query}`}
				aria-current={chip.active ? 'page' : undefined}
				data-sveltekit-noscroll
			>
				{chip.label}
			</a>
		{/each}
	</nav>
{/if}
