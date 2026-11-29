<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { get } from 'svelte/store';
	import { base } from '$app/paths';
	import OriginalExplainer from '../+page.svelte';
	import { blockIdx, tokens } from '~/store';
	import { readQwenRecording, stages, words, type Rows, type Stage } from '~/utils/qwenRecording';

	// The attention update is the combined projection, after the individual heads.
	// The two additions are distinct from the updates entering their residual joins.
	const site: Record<Stage, string> = {
		input: '.qkv .block-start-column .embedding-column .vector',
		attention_update: '.mlp .first-layer .initial .cell .vector',
		after_attention: '.mlp #embedding-residual-end .cell',
		feed_forward_update: '.mlp #mlp-residual-end .cell',
		output: '.mlp .mlp-out-column .cell .vector'
	};
	let board: HTMLElement;
	let rows: Rows<number[]> | undefined;
	let error = false;
	let first = 0;
	$: dimension = Math.min(4095, Math.max(0, Math.trunc(first || 0)));
	type Leader = {
		stage: Stage;
		word: (typeof words)[number];
		x: number;
		y: number;
		labelY: number;
		endX: number;
		endY: number;
		direction: number;
	};
	let leaders: Leader[] = [];
	const format = (value: number) =>
		(value < 0 ? '−' : value > 0 ? '+' : '') + Math.abs(value).toFixed(4);

	function positionLeaders() {
		if (!board) return;
		const bounds = board.getBoundingClientRect();
		board.style.setProperty('--diagram-top', bounds.top + window.scrollY + 'px');
		board.style.setProperty('--diagram-left', bounds.left + window.scrollX + 'px');
		leaders = stages.flatMap(({ key }) => {
			const nodes = Array.from(board.querySelectorAll('.block-steps.main ' + site[key])).slice(-2);
			const label = board.querySelector('[data-stage="' + key + '"]');
			if (!label || nodes.length !== words.length) return [];
			const box = label.getBoundingClientRect();
			const firstLane = nodes[0].getBoundingClientRect();
			return words.map((word, i) => {
				const node = nodes[i].getBoundingClientRect();
				const above = box.bottom < node.top;
				return {
					stage: key,
					word,
					x: node.left + node.width / 2 - bounds.left,
					y: node.top + node.height / 2 - bounds.top,
					labelY: firstLane.top + firstLane.height / 2 - bounds.top,
					endX: box.left + box.width / 2 - bounds.left + (i === 0 ? -5 : 5),
					endY: (above ? box.bottom : box.top) - bounds.top,
					direction: above ? -1 : 1
				};
			});
		});
	}
	onMount(() => {
		let mounted = true;
		const oldTokens = get(tokens),
			oldBlock = get(blockIdx);
		const observer = new ResizeObserver(positionLeaders);
		readQwenRecording(base)
			.then(async (data) => {
				if (!mounted) return;
				// The last two lanes are alternatives at position 39 in independent runs.
				tokens.set(['carried', 'to', 'a', ...words]);
				blockIdx.set(46);
				rows = data;
				await tick();
				if (!mounted) return;
				observer.observe(board);
				for (const selector of Object.values(site)) {
					for (const node of board.querySelectorAll('.block-steps.main ' + selector))
						observer.observe(node);
				}
				positionLeaders();
				await document.fonts.ready;
				if (mounted) positionLeaders();
			})
			.catch(() => {
				if (mounted) error = true;
			});
		return () => {
			mounted = false;
			observer.disconnect();
			tokens.set(oldTokens);
			blockIdx.set(oldBlock);
		};
	});
</script>

<svelte:head><title>Qwen block 47 · Original Transformer Explainer layout</title></svelte:head>
<section class="comparison" aria-labelledby="title">
	<header class="intro">
		<div>
			<p>Qwen3-235B-A22B-Instruct-2507 · Block 47 of 94</p>
			<h1 id="title">“distant” and “nearby” at the same token position</h1>
			<p>
				The book was carried to a <strong class="distant">distant</strong> or
				<strong class="nearby">nearby</strong> room. Each colored word follows its own run through attention
				and feed-forward.
			</p>
		</div>
		<label
			>First dimension <input
				type="number"
				min="0"
				max="4095"
				step="1"
				bind:value={first}
				on:change={() => (first = dimension)}
			/></label
		>
	</header>
	{#if rows}
		<figure bind:this={board} class="board">
			<div class="architecture"><OriginalExplainer qwenLayout /></div>
			<svg class="leaders" aria-hidden="true">
				{#each leaders as l}
					<g data-leader={l.stage} class={l.word}>
						<path
							d={`M${l.x},${l.y} C${l.x},${l.y + 28 * l.direction} ${l.endX},${l.endY - 24 * l.direction} ${l.endX},${l.endY}`}
						/>
						<circle cx={l.x} cy={l.y} r="3.4" />
						{#if l.stage === 'attention_update' || l.stage === 'feed_forward_update'}
							{@const x = l.x - (l.word === 'distant' ? 105 : 42)}
							<text {x} y={l.labelY + 1} text-anchor="middle"
								><tspan>{l.word}</tspan><tspan {x} dy="16"
									>{format(rows[l.word][l.stage][dimension])}</tspan
								></text
							>
						{/if}
					</g>
				{/each}
			</svg>
			<div class="readouts">
				{#each stages as { key, name }}
					<section class="readout" data-stage={key} aria-label={name}>
						<h2>{name}</h2>
						<table>
							<thead
								><tr
									><th scope="col">Dim.</th>{#each words as word}<th scope="col">{word}</th
										>{/each}</tr
								></thead
							>
							<tbody>
								{#each rows.distant[key].slice(dimension, dimension + 3) as _, i}
									<tr
										><th scope="row">{dimension + i}</th>
										{#each words as word}<td
												data-word={word}
												data-dim={dimension + i}
												title={String(rows[word][key][dimension + i])}
												>{format(rows[word][key][dimension + i])}</td
											>{/each}
									</tr>
								{/each}
							</tbody>
						</table>
					</section>
				{/each}
			</div>
			<figcaption>
				Numbers on the ribbons show dimension {dimension} at position 39. Each callout gives the recorded
				coordinates to four decimals. The mask shows the visible context for each run. Ribbon widths
				are schematic. Each feed-forward update combines eight expert outputs.
			</figcaption>
		</figure>
	{:else}<p role="status">
			{error
				? 'The recording could not be loaded. Reload to try again.'
				: 'Loading recorded paths…'}
		</p>{/if}
</section>

<style>
	.comparison {
		color: #1e293b;
		padding: 0 2vw 1rem;
		font:
			16px/1.4 Inter,
			system-ui,
			sans-serif;
		--min-column-width: 1.2rem;
	}
	.intro {
		display: flex;
		justify-content: space-between;
		align-items: end;
		gap: 1rem;
		padding: 0.15rem 0 0.6rem;
	}
	.intro p:first-child {
		font-size: 0.8rem;
		font-weight: 650;
		color: #586478;
	}
	h1 {
		font-size: clamp(1.55rem, 2.5vw, 2.3rem);
		font-weight: 720;
		letter-spacing: -0.035em;
		line-height: 1.18;
		margin: 0.15rem 0 0.25rem;
	}
	.intro p:last-child {
		color: #475569;
	}
	label {
		white-space: nowrap;
		font-size: 0.8rem;
		font-weight: 600;
	}
	input {
		width: 4.5rem;
		padding: 0.3rem;
		margin-left: 0.3rem;
		border: 1px solid #a8b3c3;
		border-radius: 0.3rem;
	}
	.board {
		min-width: 1190px;
		display: flow-root;
		margin: 0;
		position: relative;
	}
	.architecture {
		height: 395px;
		margin: 100px 0 162px;
		pointer-events: none;
	}
	/* The original Sankey calculates paths in document coordinates. Translate its two SVGs
	   to the document origin even when the study heading and surrounding page reflow. */
	.architecture :global(.sankey) {
		top: calc(-1 * var(--diagram-top, 0px));
		left: calc(-1 * var(--diagram-left, 0px));
	}
	.architecture :global(.sankey svg.sankey-top),
	.architecture :global(.sankey svg.sankey-back) {
		overflow: visible;
	}
	.architecture :global(.steps) {
		grid-template-columns: auto minmax(0, 1fr) 5.2rem;
	}
	.architecture :global(.steps .blocks .block-steps) {
		grid-template-columns: minmax(7rem, 0.55fr) minmax(0, 2fr) minmax(0, 1.15fr);
	}
	.architecture :global(.head-title),
	.architecture :global(.dropout),
	.architecture :global(.operation-col.activation),
	.architecture :global(.ln .guide-text),
	.architecture :global(.embedding .title svg) {
		display: none;
	}
	.architecture :global(.head-card:nth-child(n + 5)) {
		display: none;
	}
	.architecture :global(.head-block .qkv) {
		gap: 2.35rem;
		padding-left: 4.5rem;
	}
	.architecture :global(.attention .heads) {
		padding: 0 1.9rem 0 4.6rem;
	}
	.architecture :global(.attention .head-block) {
		max-height: 285px;
	}
	.architecture :global(.qwen-layout .step > .title) {
		font-weight: 600;
		color: #64748b;
		padding-bottom: 0.95rem;
	}
	.architecture :global(.qwen-layout .continuation .content) {
		color: #8495b0;
		font-size: 1.5rem;
	}
	.architecture :global(.column .cell:nth-last-child(2) .label) {
		color: #24578a;
		font-weight: 700;
	}
	.architecture :global(.column .cell:last-child .label) {
		color: #793d78;
		font-weight: 700;
	}
	.architecture :global(.head-block .column) {
		gap: 0.62rem;
	}
	.architecture :global(.head-block .column .cell .label) {
		white-space: nowrap;
		font-size: 10px;
		line-height: 11px;
		height: 11px;
	}
	.architecture :global(.head-block .column .cell .label.float) {
		left: -0.45rem;
	}
	.architecture :global(.mlp .initial .cell:nth-last-child(-n + 2) .label),
	.architecture :global(.mlp .out-label .label),
	.architecture :global(.head-out .title) {
		visibility: hidden;
	}
	.architecture :global(.mlpUp.path-group path:nth-last-child(2)),
	.architecture :global(.mlpDown.path-group path:nth-last-child(2)) {
		fill: #accded;
	}
	.architecture :global(.mlpUp.path-group path:last-child),
	.architecture :global(.mlpDown.path-group path:last-child) {
		fill: #d5b9e3;
	}
	.architecture :global(.qwen-layout .residual-text) {
		display: none;
	}
	.architecture :global(.mlpUp.path-group path:nth-last-child(-n + 2)),
	.architecture :global(.mlpDown.path-group path:nth-last-child(-n + 2)) {
		opacity: 0.64;
	}
	.distant,
	.leaders .distant {
		color: #24578a;
	}
	.nearby,
	.leaders .nearby {
		color: #793d78;
	}
	.leaders {
		position: absolute;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
		z-index: 202;
		pointer-events: none;
		overflow: visible;
	}
	.leaders path {
		fill: none;
		stroke: currentColor;
		stroke-opacity: 0.68;
		stroke-width: 1.1;
		stroke-dasharray: 3 3;
	}
	.leaders text {
		font:
			650 13px Inter,
			system-ui,
			sans-serif;
		fill: currentColor;
		paint-order: stroke;
		stroke: white;
		stroke-width: 4px;
		stroke-linejoin: round;
	}
	.leaders circle {
		fill: currentColor;
		stroke: white;
		stroke-width: 1;
	}
	.readouts {
		display: contents;
	}
	.readout {
		position: absolute;
		z-index: 203;
		width: 18.5%;
		border: 1px solid #d5dfeb;
		border-top: 2px solid #a7b7d0;
		border-radius: 4px;
		background: white;
		padding: 0.4rem 0.55rem;
	}
	.readout[data-stage='input'] {
		left: 6.5%;
		top: 7px;
	}
	.readout[data-stage='attention_update'] {
		left: 48%;
		top: 510px;
	}
	.readout[data-stage='after_attention'] {
		left: 60.5%;
		top: 7px;
	}
	.readout[data-stage='feed_forward_update'] {
		left: 77%;
		top: 510px;
	}
	.readout[data-stage='output'] {
		right: 0;
		top: 7px;
	}
	.readout h2 {
		font-size: 0.94rem;
		font-weight: 700;
		line-height: 1.25;
		margin-bottom: 0.35rem;
	}
	table {
		border-collapse: collapse;
		width: 100%;
		font-size: 0.9rem;
		font-variant-numeric: tabular-nums;
	}
	th,
	td {
		text-align: right;
		padding: 0.08rem 0.18rem;
	}
	th:first-child {
		text-align: left;
		color: #64748b;
		font-weight: 500;
	}
	thead th {
		font-size: 0.78rem;
	}
	th:nth-child(2),
	td:nth-child(2) {
		color: #24578a;
	}
	th:nth-child(3),
	td:nth-child(3) {
		color: #793d78;
	}
	figcaption {
		margin-top: 0.85rem;
		padding: 0.5rem 0;
		border-top: 1px solid #d9e0e7;
		font-size: 0.83rem;
		color: #516174;
	}
	@media (min-width: 951px) and (max-height: 820px) {
		.architecture {
			height: 355px;
			margin: 87px 0 150px;
		}
		.architecture :global(.attention .head-block) {
			max-height: 250px;
		}
		.architecture :global(.head-block .qkv) {
			gap: 1.6rem;
		}
		.readout[data-stage='attention_update'],
		.readout[data-stage='feed_forward_update'] {
			top: 465px;
		}
		.readout th,
		.readout td {
			line-height: 1.28;
		}
	}
	@media (max-width: 950px) {
		.intro {
			align-items: start;
			flex-wrap: wrap;
		}
		.comparison {
			padding-inline: 0.8rem;
		}
	}
</style>
