<script lang="ts">
	import { onMount } from 'svelte';
	import { get } from 'svelte/store';
	import Homepage from '../+page.svelte';
	import { blockIdx, tokens } from '~/store';
	import recording from './recording.json';

	const runs = recording.runs.map((run) => ({
		...run,
		parts: run.prompt.split(/(The (?:narrator|grown-ups))(?= described it as)/g),
		margin: run.logits.A - run.logits.B
	}));
	const delta = runs[1].margin - runs[0].margin;
	const letters = ['A', 'B'] as const;
	const scale = Math.ceil(Math.max(...runs.flatMap((r) => Object.values(r.logits))) / 10) * 10;
	const signed = (n: number) => (n >= 0 ? '+' : '−') + Math.abs(n).toFixed(3);
	let selected = 0;
	let mounted = false;
	$: active = runs[selected];
	$: if (mounted) tokens.set(active.excerpt.map((word) => word.trimStart()));

	onMount(() => {
		const before = { tokens: get(tokens), block: get(blockIdx) };
		blockIdx.set(0);
		mounted = true;
		return () => {
			mounted = false;
			tokens.set(before.tokens);
			blockIdx.set(before.block);
		};
	});
</script>

<svelte:head>
	<title>Drawing comparison · Transformer Explainer</title>
	<meta
		name="description"
		content="Compare two recorded Qwen prompts, follow the transformer architecture, and calculate the change in the first answer token."
	/>
</svelte:head>

<article class="drawing">
	<header class="intro">
		<h1>Who described the drawing as a hat?</h1>
		<p>The speaker changes between these two prompts. Qwen answers the same question in each.</p>
	</header>
	<div class="prompts">
		{#each runs as run, index}
			<section class="prompt" aria-label={run.label + ' prompt'}>
				<h2>{run.label}</h2>
				<div class="text" data-prompt={index}>
					{#each run.parts as part, i}{#if i % 2}<mark class:adult={part === 'The grown-ups'}
								>{part}</mark
							>{:else}{part}{/if}{/each}
				</div>
			</section>
		{/each}
	</div>

	<section class="model" aria-labelledby="model-title">
		<div class="model-header">
			<div>
				<h2 id="model-title">Inside Qwen’s 94 blocks</h2>
				<p>
					Block 1 is expanded. The ribbons illustrate the architecture. This run recorded the final
					scores only.
				</p>
			</div>
			<div class="switch" role="group" aria-label="Prompt shown in the diagram">
				{#each runs as run, index}
					<button
						type="button"
						disabled={!mounted}
						aria-pressed={selected === index}
						on:click={() => (selected = index)}>{run.label}</button
					>
				{/each}
			</div>
		</div>
		<!-- svelte-ignore a11y_no_noninteractive_tabindex (The wide diagram can be scrolled from the keyboard.) -->
		<div
			class="scroll"
			tabindex="0"
			role="region"
			aria-label="Transformer diagram, scroll horizontally on small screens"
		>
			<div class="flow">
				<div class="block">
					{#if mounted}<Homepage qwenLayout drawingLayout />{/if}
				</div>
				<section class="output" aria-label="Selected prompt output">
					<h3>Next-token logits</h3>
					<p>After block 94</p>
					{#each letters as letter}
						<div class="score">
							<div>
								<span>{letter} · {letter === 'A' ? 'hat' : 'boa'}</span><b
									>{active.logits[letter].toFixed(3)}</b
								>
							</div>
							<div class="track">
								<i
									class:boa={letter === 'B'}
									style:width={(100 * active.logits[letter]) / scale + '%'}
								></i>
							</div>
						</div>
					{/each}
					<p class="outcome">{active.label}<br /><strong>{signed(active.margin)} nats</strong></p>
				</section>
			</div>
		</div>
		<p class="caption">
			Four input tokens from the first description are shown. Each block has 64 query heads sharing
			four sets of keys and values. Its feed-forward layer combines eight of 128 experts per token.
			The output uses the full prompt.
		</p>
	</section>

	<section class="calculation" aria-label="Change in answer preference">
		<div class="calc-head">
			<h2>From logits to nats</h2>
			<p>
				A is the hat. B is the boa. At the first answer position, log P(A) − log P(B) equals logit A
				− logit B.
			</p>
		</div>
		<div class="equations">
			{#each runs as run}
				<div>
					<h3>{run.label}</h3>
					<p>
						{run.logits.A.toFixed(3)} − {run.logits.B.toFixed(3)}
						<strong>= {signed(run.margin)}</strong>
					</p>
				</div>
			{/each}
			<div class="difference">
				<h3>Shift in the A − B margin</h3>
				<p>
					{signed(runs[1].margin)} − ({signed(runs[0].margin)})
					<strong>= {signed(delta)} nats</strong>
				</p>
				<span class="direction">{Math.abs(delta).toFixed(3)} nats toward B (boa)</span>
			</div>
		</div>
	</section>
	<footer>
		{recording.checkpoint} ·
		<a
			href={'https://huggingface.co/' +
				recording.checkpoint +
				'/blob/' +
				recording.revision +
				'/config.json'}>Model configuration</a
		>
	</footer>
</article>

<style>
	.drawing {
		--ink: #202636;
		--muted: #505c70;
		--edge: #d4dce7;
		--blue: #245b9c;
		--plum: #70408e;
		margin: 0 auto;
		max-width: 1600px;
		padding: 1rem clamp(16px, 3.2vw, 52px) 2rem;
		color: var(--ink);
		font:
			15px/1.46 Inter,
			system-ui,
			sans-serif;
	}
	.intro {
		margin: 0 0 1rem;
	}
	h1,
	h2,
	h3,
	p {
		margin: 0;
	}
	h1 {
		font-size: clamp(1.65rem, 3vw, 2.65rem);
		font-weight: 720;
		letter-spacing: -0.04em;
		line-height: 1.12;
	}
	.intro p,
	.model-header p,
	.calc-head p,
	.caption,
	footer {
		color: var(--muted);
	}
	.intro p {
		margin-top: 0.35rem;
	}
	h2 {
		font-size: 1.25rem;
		line-height: 1.25;
		font-weight: 680;
		letter-spacing: -0.025em;
	}
	.prompts {
		display: grid;
		grid-template-columns: 1fr 1fr;
		background: #fbfcfe;
		border: 1px solid var(--edge);
		border-radius: 6px;
	}
	.prompt {
		padding: 0.85rem 1.15rem 1rem;
		min-width: 0;
	}
	.prompt + .prompt {
		border-left: 1px solid var(--edge);
	}
	.prompt h2 {
		font-size: 1.02rem;
		margin-bottom: 0.4rem;
	}
	.text {
		white-space: pre-line;
		line-height: 1.5;
		font-size: 0.88rem;
	}
	mark {
		background: #ede4f5;
		color: #562e70;
		border-radius: 2px;
		padding: 0.02em 0;
		font-weight: 650;
		white-space: nowrap;
	}
	mark.adult {
		background: #dceaf8;
		color: #214f80;
	}
	.model {
		margin-top: 1.3rem;
	}
	.model-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.7rem 1.25rem;
	}
	.model-header p,
	.calc-head p,
	.caption {
		font-size: 0.84rem;
		margin-top: 0.22rem;
	}
	.switch {
		display: flex;
		flex-shrink: 0;
		padding: 3px;
		gap: 2px;
		background: #edf1f6;
		border: 1px solid #d1d9e4;
		border-radius: 6px;
	}
	.switch button {
		color: var(--muted);
		font-size: 0.8rem;
		padding: 0.35rem 0.65rem;
		border: 1px solid transparent;
		border-radius: 4px;
	}
	.switch button[aria-pressed='true'] {
		background: white;
		color: var(--ink);
		font-weight: 650;
		border-color: #c1ccdb;
		box-shadow: 0 1px 2px #26365216;
	}
	.switch button:focus-visible,
	.scroll:focus-visible,
	footer a:focus-visible {
		outline: 2px solid #375eaa;
		outline-offset: 2px;
	}
	.scroll {
		overflow-x: auto;
		overflow-y: hidden;
		margin-top: 0.65rem;
		border-block: 1px solid var(--edge);
	}
	.flow {
		min-width: 1240px;
		display: grid;
		grid-template-columns: minmax(0, 1fr) 165px;
		gap: 14px;
		align-items: center;
	}
	.block {
		position: relative;
		min-width: 0;
		height: 265px;
		overflow: hidden;
		pointer-events: none;
		--min-column-width: 1.05rem;
	}

	.block :global(.sankey svg) {
		overflow: visible;
	}
	.block :global(.steps) {
		grid-template-columns: auto minmax(0, 1fr) 92px;
	}
	.block :global(.steps .blocks .block-steps) {
		grid-template-columns: minmax(5rem, 0.5fr) minmax(0, 2fr) minmax(0, 1.05fr);
	}
	.block :global(.qwen-layout .step > .title) {
		color: #4a586c;
		font-size: 0.8rem;
		font-weight: 650;
		padding-bottom: 0.55rem;
	}
	.block :global(.nodes) {
		padding: 0.25rem 0 0;
	}
	.block :global(.head-block) {
		max-height: 150px;
	}
	.block :global(.attention .heads) {
		padding: 0 1.7rem 0 3rem;
	}
	.block :global(.head-block .qkv) {
		padding-left: 3rem;
		gap: 1.15rem;
	}
	.block :global(.head-block .column) {
		gap: 0.35rem;
	}
	.block :global(.head-block .column .label) {
		display: none;
	}
	.block :global(.head-title),
	.block :global(.dropout),
	.block :global(.operation-col.activation),
	.block :global(.ln .guide-text),
	.block :global(.embedding .title svg),
	.block :global(.residual-text),
	.block :global(.head-card:nth-child(n + 5)),
	.block :global(.mlp .out-label .label),
	.block :global(.mlp .initial .label) {
		display: none;
	}
	.block :global(.head-out) {
		margin: 0 1rem;
	}
	.block :global(.mask-label) {
		font-size: 0.65rem;
	}
	.block :global(.column .cell .label) {
		font-size: 0.78rem;
	}
	.output {
		border-left: 1px solid var(--edge);
		padding: 0.45rem 0.85rem;
		line-height: 1.3;
	}
	.output h3,
	.equations h3 {
		font-size: 0.86rem;
		font-weight: 650;
	}
	.output > p {
		font-size: 0.74rem;
		color: var(--muted);
	}
	.score {
		margin: 0.62rem 0;
	}
	.score > div:first-child {
		display: flex;
		justify-content: space-between;
		font:
			600 0.82rem/1.4 ui-monospace,
			monospace;
	}
	.track {
		height: 5px;
		background: #ebeff5;
	}
	.track i {
		display: block;
		height: 100%;
		background: var(--blue);
	}
	.track i.boa {
		background: var(--plum);
	}
	.output .outcome {
		margin-top: 0.7rem;
	}
	.outcome strong {
		font-size: 0.92rem;
		color: var(--ink);
	}
	.caption {
		margin-top: 0.45rem;
	}
	.calculation {
		margin-top: 1.2rem;
	}
	.equations {
		display: grid;
		grid-template-columns: 1fr 1fr 1.15fr;
		border: 1px solid var(--edge);
		border-radius: 6px;
		overflow: hidden;
		margin-top: 0.65rem;
	}
	.equations > div {
		padding: 0.68rem 0.9rem;
	}
	.equations > div + div {
		border-left: 1px solid var(--edge);
	}
	.equations h3 {
		color: var(--muted);
	}
	.equations p {
		font:
			500 clamp(12px, 1.1vw, 17px) / 1.6 ui-monospace,
			monospace;
		white-space: nowrap;
	}
	.difference {
		background: #f0edf8;
	}
	.difference strong {
		color: #57317b;
	}
	.direction {
		font-size: 0.78rem;
		color: #57317b;
	}
	footer {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35em;
		font-size: 0.7rem;
		margin-top: 1.2rem;
	}
	footer a {
		text-decoration: underline;
	}
	@media (max-width: 900px) {
		.equations {
			grid-template-columns: 1fr 1fr;
		}
		.equations .difference {
			grid-column: 1/-1;
			border-left: 0;
			border-top: 1px solid var(--edge);
		}
	}
	@media (max-width: 640px) {
		.model-header {
			align-items: start;
			flex-direction: column;
		}
		.prompt {
			padding: 0.65rem 0.6rem;
		}
		.text {
			font-size: 0.76rem;
		}
		.prompt h2 {
			font-size: 0.85rem;
		}
		.equations {
			display: block;
		}
		.equations > div + div {
			border-left: 0;
			border-top: 1px solid var(--edge);
		}
	}
</style>
