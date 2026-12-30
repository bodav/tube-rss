<script lang="ts">
	import { onMount } from 'svelte';

	type Theme = 'light' | 'dark';

	// Unknown until mounted: the prerendered HTML can't know the visitor's preference.
	let theme = $state<Theme | null>(null);

	onMount(() => {
		const saved = document.documentElement.dataset.theme;
		theme =
			saved === 'light' || saved === 'dark'
				? saved
				: matchMedia('(prefers-color-scheme: light)').matches
					? 'light'
					: 'dark';
	});

	function toggle() {
		const next: Theme = theme === 'light' ? 'dark' : 'light';
		theme = next;
		document.documentElement.dataset.theme = next;
		try {
			localStorage.setItem('theme', next);
		} catch {
			// Storage can be unavailable (private mode); the choice then lasts for this visit.
		}
	}
</script>

<button
	type="button"
	class="yt-theme-btn"
	onclick={toggle}
	aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
	title={theme === 'light' ? 'Dark theme' : 'Light theme'}
>
	{#if theme === 'light'}
		<!-- moon -->
		<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
			<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" stroke-linejoin="round" />
		</svg>
	{:else}
		<!-- sun -->
		<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
			<circle cx="12" cy="12" r="4" />
			<path
				d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
				stroke-linecap="round"
			/>
		</svg>
	{/if}
</button>
