<script context="module" lang="ts">
	const words = ['distant', 'nearby'] as const;
	const stages = [
		{ key: 'input', name: 'Block input' },
		{ key: 'attention_update', name: 'Self-attention update' },
		{ key: 'after_attention', name: 'After attention addition' },
		{ key: 'feed_forward_update', name: 'Feed-forward update' },
		{ key: 'output', name: 'After feed-forward addition' }
	] as const;
	type Rows<T> = Record<typeof words[number], Record<typeof stages[number]['key'], T>>;
	declare const qwenBlock47: { width: number; rows: Rows<string> };
	declare function decodeQwenRow(encoded: string): number[];
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import Sankey from '~/components/Sankey.svelte';
	import VectorCanvas from '~/components/common/VectorCanvas.svelte';

	let rows: Rows<number[]> | undefined;
	let failed = false;
	let first = 0;
	$: coordinate = Math.min(4095, Math.max(0, Math.trunc(first || 0)));

	// Both runs have the same topology. Each selector matches exactly one port per run, in DOM order.
	const selectPort = (stage: string, port: string) => `[data-recorded-block] [data-stage="${stage}"] .${port}`;
	const links = stages.slice(1).map((stage, index) => ({
		from: selectPort(stages[index].key, 'outlet'), to: selectPort(stage.key, 'inlet'),
		fill: '#9ab6d1', opacity: 0.75
	}));
	for (const [from, to] of [['input', 'after_attention'], ['after_attention', 'output']]) {
		links.push({ from: selectPort(from, 'skip-out'), to: selectPort(to, 'skip-in'), fill: '#94a2b4', opacity: 0.7 });
	}
	const signed = (n: number) => (n < 0 ? '−' : n > 0 ? '+' : '') + Math.abs(n).toFixed(4);
	function shade(x: number) {
		if (!Number.isFinite(x)) return '#fff';
		const color = x < 0 ? [43, 100, 159] : [147, 65, 129];
		const strength = Math.min(1, Math.abs(x));
		return 'rgb(' + color.map(c => Math.round(248 + (c - 248) * strength)).join(',') + ')';
	}
	onMount(() => {
		function loadRows() {
			rows = Object.fromEntries(words.map(word => [word, Object.fromEntries(stages.map(({key}) =>
				[key, decodeQwenRow(qwenBlock47.rows[word][key])]
			))])) as Rows<number[]>;
		}
		if (typeof qwenBlock47 !== 'undefined') {
			loadRows();
			return;
		}
		const script = document.createElement('script');
		script.src = base + '/superframes/qwen-block-47-data.js';
		script.onload = loadRows;
		script.onerror = () => failed = true;
		document.head.append(script);
		return () => { script.onload = null; script.onerror = null; };
	});
</script>

<svelte:head><title>Qwen block 47 · Transformer Explainer</title></svelte:head>
<figure aria-labelledby="block-title">
	<header class="intro">
		<div>
			<p class="model">Qwen3-235B-A22B-Instruct-2507 · Block 47 of 94</p>
			<h1 id="block-title">“distant” and “nearby” through block 47</h1>
			<p>Two runs at token position 39. At each +, the block adds its update to the incoming state.</p>
		</div>
		<label>First dimension <input type="number" min="0" max="4095" step="1" bind:value={first} on:change={() => first = coordinate}></label>
	</header>
	{#if rows}
		<div class="diagram" data-recorded-block>
			<div class="ribbons" aria-hidden="true"><Sankey recordedLinks={links} /></div>
			{#each words as word}
				<section class="lane" class:donor={word === 'nearby'} aria-label={word + ' run'} data-word={word}>
					<header class="token">
						<div><span>{word === 'distant' ? 'Recipient' : 'Donor'}</span><h2>“{word}”</h2></div>
						<p>… to a <strong>{word}</strong> room …</p>
					</header>
					{#each stages as stage, index}
						{@const update = index === 1 || index === 3}
						{@const merged = index === 2 || index === 4}
						<div class="stage" class:update class:merged data-stage={stage.key}>
							<i class="port inlet"></i><i class="port outlet"></i>
							{#if index === 0 || index === 2}<i class="port skip-out"></i>{/if}
							{#if merged}<i class="port skip-in"></i><span class="plus" aria-label="Residual addition">+</span>{/if}
							<div class="strip" aria-hidden="true">
								<VectorCanvas data={rows[word][stage.key].slice(coordinate, coordinate + 48)} colorScale={shade} active />
							</div>
							<div class="node-name">
								<h3>{stage.name}</h3>
								{#if update}<small>{index === 1 ? 'RMSNorm → self-attention' : 'RMSNorm → 8 experts'}</small>{/if}
							</div>
							<div class="values">
								{#each rows[word][stage.key].slice(coordinate, coordinate + 3) as value, i}
									<div data-dim={coordinate + i} title={String(value)}>
										<small>dim {coordinate + i}</small><b>{signed(value)}</b>
									</div>
								{/each}
							</div>
						</div>
					{/each}
				</section>
			{/each}
		</div>
		<figcaption><strong>Patch at the block output</strong> All 4,096 values at “nearby” replace the state at “distant” after the second addition.</figcaption>
	{:else}
		<p role="status">{failed ? 'The recorded block could not be loaded. Reload the page to try again.' : 'Loading the recorded block…'}</p>
	{/if}
</figure>

<style>
	figure {width: min(100%, 88rem); margin: 0 auto; padding: .8rem clamp(1rem,3vw,3rem) 1.4rem; color:#192534; font-family: Inter, system-ui, sans-serif}
	.intro {display:flex; gap:.7rem 1rem; align-items:end; justify-content:space-between; margin-bottom:1rem}
	.model {font-size:.86rem; font-weight:650; color:#526275}
	h1 {font-size:clamp(1.6rem,3.1vw,2.6rem); line-height:1.14; margin:.15rem 0 .25rem; font-weight:730; letter-spacing:-.035em}
	.intro p:last-child {font-size:1rem; color:#425063}
	label {font-size:.86rem; font-weight:600; white-space:nowrap}
	input {width:4.7rem; padding:.28rem .42rem; margin-left:.25rem; border:1px solid #a4b3c1; border-radius:.35rem; color:#243445}
	.diagram {position:relative; isolation:isolate; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:clamp(.75rem,2vw,2rem)}
	.ribbons {position:absolute; inset:0; pointer-events:none; z-index:0}
	.lane {--ink:#245789; --stroke:#adcadc; --bg:#f3f8fd; display:flex; flex-direction:column; min-width:0; padding:0 .8rem .25rem; color:#212936}
	.lane.donor {--ink:#773e76; --stroke:#d1b8d4; --bg:#faf5fb}
	.token {position:relative; display:flex; align-items:baseline; justify-content:space-between; gap:.35rem .8rem; padding:.45rem 0; margin-bottom:.5rem; border-bottom:2px solid var(--stroke); color:var(--ink)}
	.token div {display:flex; align-items:baseline; gap:.6rem}
	.token span {font-size:.85rem; font-weight:600}
	.token h2 {font-size:clamp(1.22rem,2vw,1.75rem); font-weight:720; line-height:1.2}
	.token p {font-size:.91rem; color:#5b6471}
	.stage {position:relative; z-index:1; display:flex; gap:.6rem; align-items:center; min-height:3.8rem; margin:0 1.1rem; padding:.38rem .8rem; border:1px solid var(--stroke); border-radius:.44rem; background:white; box-shadow:0 1px 2px #20344c0a}
	.stage + .stage {margin-top:1.55rem}
	.stage.update {margin-left:4.8rem; margin-right:.15rem; background:var(--bg)}
	.node-name {flex:1; min-width:0}
	h3 {font-size:clamp(.85rem,1.2vw,1.05rem); line-height:1.18; font-weight:650}
	.node-name small {display:block; font-size:.73rem; color:#586578; margin-top:.17rem}
	.strip {position:relative; width:.55rem; height:2.4rem; flex:none; overflow:hidden; border:1px solid #b3bdc8; border-radius:.1rem}
	.values {display:grid; grid-auto-columns:minmax(4.1rem,1fr); grid-auto-flow:column; gap:clamp(.25rem,.8vw,.85rem)}
	.values small {display:block; color:#5c6673; font-size:.71rem}
	.values b {color:var(--ink); font-size:clamp(.9rem,1.28vw,1.18rem); font-variant-numeric:tabular-nums; font-weight:650}
	.port {position:absolute; left:5.2rem; width:.62rem; height:0; pointer-events:none}
	.update .port {left:1.5rem}
	.inlet, .skip-in {top:-1px}
	.outlet, .skip-out {bottom:-1px}
	.skip-in, .skip-out {left:1.05rem; width:.38rem}
	.merged .inlet {left:1.5rem}
	.plus {position:absolute; left:.85rem; top:0; transform:translateY(-65%); border:1px solid #75859a; border-radius:50%; width:1.35rem; height:1.35rem; text-align:center; line-height:1.15rem; background:#fff; color:#384952; font-size:1.15rem}
	figcaption {border-top:1px solid #cfd7df; margin-top:.8rem; padding:.6rem .8rem; font-size:.96rem; color:#465365}
	figcaption strong {margin-right:.55rem; color:#202e3d}
	@media(max-width:1000px) {
		.stage {margin-inline:.2rem; padding-inline:.45rem; gap:.4rem}
		.stage.update {margin-left:2.5rem}
		.token p {display:none}
		.values {grid-auto-columns:minmax(3.55rem,1fr)}
	}
	@media(max-width:700px) {
		figure {padding-inline:.65rem}
		.intro {align-items:start; flex-direction:column}
		.diagram {gap:.45rem}
		.lane {padding-inline:0}
		.token div {flex-wrap:wrap; gap:.15rem .35rem}
		.stage, .stage.update {display:block; min-height:7.6rem; margin-right:0; padding:.55rem .32rem .4rem}
		.stage.update {margin-left:1.1rem}
		.stage + .stage {margin-top:1rem}
		.port {left:2.1rem}
		.strip {display:none}
		.node-name {min-height:2.5rem}
		.values {display:block}
		.values div {display:flex; align-items:baseline; justify-content:space-between; gap:.2rem}
		.plus {height:1rem; width:1rem; line-height:.81rem; font-size:.85rem; left:.3rem}
		.skip-in, .skip-out {left:.35rem; width:.25rem}
		.merged .inlet {left:.75rem}
		figcaption strong {display:block}
	}
</style>
