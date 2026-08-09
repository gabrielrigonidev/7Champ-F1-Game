<script lang="ts">
	interface Props {
		rows: string[];
		palette: Record<string, string>;
		cell?: number;
		label?: string;
	}

	let { rows, palette, cell = 8, label = '' }: Props = $props();
	const cols = $derived(rows[0]?.length ?? 0);
</script>

<svg
	viewBox="0 0 {cols} {rows.length}"
	width={cols * cell}
	height={rows.length * cell}
	role="img"
	aria-label={label}
	shape-rendering="crispEdges"
>
	{#each rows as row, y (y)}
		{#each row.split('') as char, x (x)}
			{#if char !== '.'}
				<rect {x} {y} width="1" height="1" fill={palette[char]} />
			{/if}
		{/each}
	{/each}
</svg>
