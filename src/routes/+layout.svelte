<script lang="ts">
	import './layout.css';
	import { asset } from '$app/paths';
	import favicon from '#lib/assets/favicon.svg';

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" type="image/svg+xml" href={favicon} />
	<link rel="apple-touch-icon" href={asset('apple-touch-icon.png')} />
</svelte:head>
{@render children()}
