<script lang="ts">
	import { tick } from 'svelte';
	import PixelArt from './PixelArt.svelte';
	import { INFO_ICON_PALETTE, INFO_ICON_ROWS } from '$lib/pixelArt';

	interface Props {
		text: string;
	}
	let { text }: Props = $props();

	const GAP = 8;
	const EDGE_PADDING = 8;

	let triggerEl: HTMLButtonElement | undefined = $state();
	let bubbleEl: HTMLSpanElement | undefined = $state();
	let visible = $state(false);
	// Positioned via getBoundingClientRect (viewport-relative, position:fixed)
	// rather than CSS absolute + a hover sibling selector — the trigger can
	// sit inside a horizontally-scrolling table (.table-scroll), and any
	// ancestor with overflow-x:auto clips an absolutely-positioned bubble
	// that escapes its bounds. Fixed positioning sidesteps that entirely.
	let ready = $state(false);
	let top = $state(0);
	let left = $state(0);

	async function show() {
		visible = true;
		ready = false;
		await tick();
		reposition();
		ready = true;
	}

	function hide() {
		visible = false;
		ready = false;
	}

	function reposition() {
		if (!triggerEl || !bubbleEl) return;
		const triggerRect = triggerEl.getBoundingClientRect();
		const bubbleRect = bubbleEl.getBoundingClientRect();

		let nextLeft = triggerRect.left + triggerRect.width / 2 - bubbleRect.width / 2;
		nextLeft = Math.max(
			EDGE_PADDING,
			Math.min(nextLeft, window.innerWidth - bubbleRect.width - EDGE_PADDING)
		);

		top = triggerRect.top - bubbleRect.height - GAP;
		left = nextLeft;
	}
</script>

<span class="tooltip-wrap">
	<button
		type="button"
		class="tooltip-trigger"
		aria-label={text}
		bind:this={triggerEl}
		onpointerenter={show}
		onpointerleave={hide}
		onfocus={show}
		onblur={hide}
	>
		<PixelArt rows={INFO_ICON_ROWS} palette={INFO_ICON_PALETTE} cell={1.1} label="" />
	</button>
	{#if visible}
		<span
			class="tooltip-bubble"
			class:ready
			role="tooltip"
			bind:this={bubbleEl}
			style:top="{top}px"
			style:left="{left}px"
		>
			{text}
		</span>
	{/if}
</span>

<style>
	.tooltip-wrap {
		position: relative;
		display: inline-flex;
		vertical-align: middle;
		margin-left: 0.35rem;
	}

	.tooltip-trigger {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: none;
		border: none;
		padding: 0;
		line-height: 0;
		cursor: help;
		opacity: 0.75;
		transition: opacity 0.15s ease;
	}

	.tooltip-trigger:hover,
	.tooltip-trigger:focus {
		opacity: 1;
	}

	.tooltip-bubble {
		position: fixed;
		width: max-content;
		max-width: 14rem;
		background: var(--bg-elevated-2);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		padding: 0.5rem 0.7rem;
		font-size: 0.78rem;
		font-weight: 400;
		text-transform: none;
		letter-spacing: normal;
		color: var(--text);
		box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4);
		opacity: 0;
		pointer-events: none;
		transition: opacity 0.12s ease;
		z-index: 1000;
	}

	.tooltip-bubble.ready {
		opacity: 1;
	}
</style>
