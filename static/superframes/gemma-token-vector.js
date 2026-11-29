/*
 * Adapted from Transformer Explainer's VectorCanvas.svelte (drawCanvas).
 * https://github.com/poloclub/transformer-explainer/blob/bfe50afba10b9b560b84143ee1107d977defa74f/src/components/common/VectorCanvas.svelte
 * This port wraps the component's coordinate-by-coordinate color strips across
 * rows, using recorded activations and a common, signed color scale.
 *
 * MIT License
 *
 * Copyright (c) 2022 Polo Club of Data Science
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

// One coordinate per pixel, read left to right, then top to bottom.
// A 2,560-value Gemma state occupies 320 columns × 8 rows. Scale with CSS.
window.drawGemmaTokenVector = function drawGemmaTokenVector(canvas, values, limit) {
  if (!values.length || !Number.isFinite(limit) || limit <= 0) {
    throw new RangeError('A token vector requires values and a positive finite color limit.');
  }
  canvas.width = Math.min(320, values.length);
  canvas.height = Math.ceil(values.length / canvas.width);
  canvas.style.imageRendering = 'pixelated';

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const zero = [250, 247, 245];
  const negative = [39, 102, 132];
  const positive = [132, 47, 66];
  for (let i = 0; i < values.length; i++) {
    const value = values[i];
    const end = value < 0 ? negative : positive;
    const strength = Math.min(1, Math.abs(value) / limit);
    const rgb = zero.map((channel, j) => Math.round(channel + strength * (end[j] - channel)));
    ctx.fillStyle = 'rgb(' + rgb.join(',') + ')';
    ctx.fillRect(i % canvas.width, Math.floor(i / canvas.width), 1, 1);
  }
};
