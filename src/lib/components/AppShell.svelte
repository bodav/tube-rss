<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import { tick } from 'svelte';
	import ThemeToggle from './ThemeToggle.svelte';

	let {
		status,
		sidebar,
		children
	}: {
		status?: string;
		sidebar: Snippet<[close: () => void]>;
		children: Snippet;
	} = $props();

	let drawerOpen = $state(false);
	let drawerEl = $state<HTMLElement>();
	let menuButton = $state<HTMLButtonElement>();

	async function openDrawer() {
		drawerOpen = true;
		await tick();
		drawerEl?.querySelector<HTMLElement>('a, button')?.focus();
	}

	function closeDrawer() {
		if (!drawerOpen) return;
		drawerOpen = false;
		menuButton?.focus();
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') closeDrawer();
	}
</script>

<svelte:window {onkeydown} />

<div class="yt-shell">
	<header class="yt-topbar">
		<button
			bind:this={menuButton}
			type="button"
			class="yt-menu-btn"
			aria-label="Open channel menu"
			aria-expanded={drawerOpen}
			aria-controls="yt-drawer"
			onclick={() => (drawerOpen ? closeDrawer() : openDrawer())}
		>
			<span aria-hidden="true">☰</span>
		</button>
		<a class="yt-logo" href={resolve('/')}>TUBE RSS</a>
		{#if status}
			<p class="yt-status">{status}</p>
		{/if}
		<ThemeToggle />
	</header>

	<div class="yt-body">
		<aside id="yt-drawer" class={['yt-aside', { 'is-open': drawerOpen }]} bind:this={drawerEl}>
			{@render sidebar(closeDrawer)}
		</aside>
		{#if drawerOpen}
			<button
				type="button"
				class="yt-backdrop"
				aria-label="Close channel menu"
				tabindex="-1"
				onclick={closeDrawer}
			></button>
		{/if}
		<main class="yt-main">
			{@render children()}
		</main>
	</div>
</div>
