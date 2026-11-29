// Shared by both diagrams. The portable data script keeps the captured BF16 rows byte-for-byte.
export const words = ['distant', 'nearby'] as const;
export const stages = [
	{ key: 'input', name: 'Block input' },
	{ key: 'attention_update', name: 'Self-attention update' },
	{ key: 'after_attention', name: 'After attention addition' },
	{ key: 'feed_forward_update', name: 'Feed-forward update' },
	{ key: 'output', name: 'After feed-forward addition' }
] as const;
export type Stage = (typeof stages)[number]['key'];
export type Rows<T> = Record<(typeof words)[number], Record<Stage, T>>;
declare const qwenBlock47: { rows: Rows<string> };
declare function decodeQwenRow(encoded: string): number[];
let scriptReady: Promise<void> | undefined;

export async function readQwenRecording(base: string): Promise<Rows<number[]>> {
	if (typeof qwenBlock47 === 'undefined') {
		scriptReady ??= new Promise<void>((resolve, reject) => {
			const script = document.createElement('script');
			script.src = base + '/superframes/qwen-block-47-data.js';
			script.onload = () => resolve();
			script.onerror = () => {
				scriptReady = undefined;
				script.remove();
				reject(new Error('Could not load the block 47 recording.'));
			};
			document.head.append(script);
		});
		await scriptReady;
	}
	return Object.fromEntries(
		words.map((word) => [
			word,
			Object.fromEntries(stages.map(({ key }) => [key, decodeQwenRow(qwenBlock47.rows[word][key])]))
		])
	) as Rows<number[]>;
}
