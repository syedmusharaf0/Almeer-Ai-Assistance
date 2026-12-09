/* AudioWorklet processor: resamples mic audio to 16 kHz mono 16-bit PCM
   and posts it to the main thread. Loaded via `new URL(..., import.meta.url)`
   so Vite bundles it. */
class Pcm16kProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this._ratio = sampleRate / 16000;
    this._carry = 0;
    this._acc = 0;
    this._count = 0;
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || !input[0]) return true;
    const data = input[0];
    const out = new Int16Array(Math.ceil(data.length / this._ratio) + 1);
    let n = 0;
    for (let i = 0; i < data.length; i++) {
      this._acc += data[i];
      this._count += 1;
      this._carry += 1;
      if (this._carry >= this._ratio) {
        const avg = this._acc / this._count;
        const v = Math.max(-1, Math.min(1, avg));
        out[n++] = v < 0 ? v * 0x8000 : v * 0x7fff;
        this._carry -= this._ratio;
        this._acc = 0;
        this._count = 0;
      }
    }
    if (n > 0) {
      const buf = out.slice(0, n).buffer;
      this.port.postMessage(buf, [buf]);
    }
    return true;
  }
}

registerProcessor("pcm-16k", Pcm16kProcessor);
