<script lang="ts">
	import { nationalityCountryCode } from '$lib/format';

	interface Props {
		nationality: string;
	}
	let { nationality }: Props = $props();

	const countryCode = $derived(nationalityCountryCode(nationality));
</script>

{#if countryCode}
	<span class="fi fi-{countryCode}" title={nationality}></span>
{:else}
	<span>{nationality}</span>
{/if}
