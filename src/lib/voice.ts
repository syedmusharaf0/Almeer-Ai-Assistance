/* Gemini Live voice session for the Nebras talk mode.
 *
 * Flow: fetch a short-lived ephemeral token from our backend
 * (GET /voice-token — the raw GEMINI_API_KEY never reaches the browser),
 * then connect directly to Google with @google/genai. Mic audio is captured
 * at 16 kHz PCM and streamed; model audio (24 kHz PCM) is played back
 * through an AudioContext queue. Grounding is a Nebras fact sheet in the
 * system instruction — the corpus is small, so this covers the questions
 * users actually ask without an extra retrieval round-trip.
 */
import { GoogleGenAI, Modality } from "@google/genai";

export type VoiceLang = "en" | "ar";
export type VoiceState = "idle" | "connecting" | "listening" | "speaking" | "error";

export type VoiceEvents = {
  onState: (state: VoiceState) => void;
  onTranscript: (who: "you" | "nebras", text: string) => void;
  onError: (message: string) => void;
};

const NEBRAS_FACTS = `You are the official voice assistant for Nebras Company Ltd (شركة نبراس المحدودة), a Saudi national expertise house based in Riyadh, on King Fahd Road. Its founders have more than 20 years of experience in contracting, operations, maintenance and cleaning in the Saudi market, serving public- and private-sector clients.

Services (list ONLY these, never add others): operation and maintenance, cleaning, labour rental / manpower supply, contracting, smart homes, interior decoration and finishing, paints.
Chairman: Mohammed Hethal Al-Dosari. No CEO is named in the knowledge base — if asked who the CEO is, say exactly that and name the chairman instead. Never invent a CEO name, a service, a sector, a client, a project or a number.
Contact: info@nebrasltd.sa, phone 0567775945, labour rental sales@nebrasltd.sa / 0542326257, address 4055 King Fahd Road, Riyadh 12333-4055, Saudi Arabia.
Reply in the same language as the user: Arabic question -> full Arabic answer; English question -> English answer. Keep answers short and spoken naturally — one or two sentences first, then a short list only if asked. If a Nebras-specific detail is not in these facts, say so in one short sentence and suggest contacting the Nebras team.`;

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function bytesToBase64(bytes: Uint8Array): string {
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk) as unknown as number[]);
  }
  return btoa(bin);
}

export class VoiceSession {
  private events: VoiceEvents;
  private lang: VoiceLang;
  private session: unknown = null;
  private ai: GoogleGenAI | null = null;
  private audioCtx: AudioContext | null = null;
  private playCtx: AudioContext | null = null;
  private micStream: MediaStream | null = null;
  private playQueue: AudioBuffer[] = [];
  private playing = false;
  private nextPlayTime = 0;
  private stopped = false;
  private userText = "";
  private modelText = "";

  constructor(lang: VoiceLang, events: VoiceEvents) {
    this.lang = lang;
    this.events = events;
  }

  async start(): Promise<void> {
    this.events.onState("connecting");
    const res = await fetch("/voice-token");
    if (!res.ok) {
      const detail = await res.json().catch(() => null);
      throw new Error(detail?.detail ?? "Voice is not available right now.");
    }
    const { token } = (await res.json()) as { token: string };
    this.ai = new GoogleGenAI({ apiKey: token, httpOptions: { apiVersion: "v1beta" } });

    this.playCtx = new AudioContext({ sampleRate: 24000 });
    await this.playCtx.resume();

    const self = this;
    this.session = await this.ai.live.connect({
      model: "gemini-4-live",
      config: {
        responseModalities: [Modality.AUDIO],
        systemInstruction: { parts: [{ text: NEBRAS_FACTS }] },
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: this.lang === "ar" ? "Kore" : "Puck" },
          },
          languageCode: this.lang === "ar" ? "ar" : "en-US",
        },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        sessionResumption: {},
        contextWindowCompression: { slidingWindow: {} },
      },
      callbacks: {
        onopen() {
          self.events.onState("listening");
          void self.startMic();
        },
        onmessage(msg: unknown) {
          self.handleMessage(msg as Record<string, unknown>);
        },
        onerror() {
          if (!self.stopped) self.events.onError("Voice connection failed. Please try again.");
        },
        onclose() {
          if (!self.stopped) self.events.onState("idle");
        },
      },
    });
  }

  private handleMessage(msg: Record<string, unknown>) {
    const serverContent = msg.serverContent as Record<string, unknown> | undefined;
    if (serverContent?.interrupted) {
      this.playQueue = [];
      this.playing = false;
      this.nextPlayTime = 0;
      this.events.onState("listening");
      return;
    }
    // Transcripts (when input/output transcription is enabled)
    const inTrans = serverContent?.inputTranscription as { text?: string } | undefined;
    if (inTrans?.text) {
      this.userText += inTrans.text;
      this.events.onTranscript("you", this.userText);
    }
    const outTrans = serverContent?.outputTranscription as { text?: string } | undefined;
    if (outTrans?.text) {
      this.modelText += outTrans.text;
      this.events.onTranscript("nebras", this.modelText);
      this.events.onState("speaking");
    }
    if (serverContent?.turnComplete) {
      this.userText = "";
      this.modelText = "";
      this.events.onState("listening");
    }
    // Audio chunks: msg.data (base64 PCM 24 kHz) or inside modelTurn parts
    const data = (msg as { data?: string }).data;
    if (typeof data === "string" && data.length > 0) {
      this.enqueueAudio(data);
      return;
    }
    const turn = serverContent?.modelTurn as { parts?: { inlineData?: { data?: string } }[] } | undefined;
    for (const part of turn?.parts ?? []) {
      if (part.inlineData?.data) this.enqueueAudio(part.inlineData.data);
    }
  }

  private enqueueAudio(b64: string) {
    if (!this.playCtx || this.stopped) return;
    const bytes = base64ToBytes(b64);
    const samples = new Int16Array(bytes.buffer);
    const float = new Float32Array(samples.length);
    for (let i = 0; i < samples.length; i++) float[i] = samples[i] / 32768;
    const buffer = this.playCtx.createBuffer(1, float.length, 24000);
    buffer.copyToChannel(float, 0);
    this.playQueue.push(buffer);
    this.events.onState("speaking");
    void this.drainQueue();
  }

  private async drainQueue() {
    if (this.playing || !this.playCtx) return;
    this.playing = true;
    while (this.playQueue.length > 0 && !this.stopped) {
      const buffer = this.playQueue.shift()!;
      const ctx = this.playCtx;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(ctx.destination);
      const startAt = Math.max(ctx.currentTime, this.nextPlayTime);
      src.start(startAt);
      this.nextPlayTime = startAt + buffer.duration;
      await new Promise((resolve) => {
        src.onended = resolve;
      });
    }
    this.playing = false;
    if (!this.stopped) this.events.onState("listening");
  }

  private async startMic() {
    try {
      this.micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.audioCtx = new AudioContext();
      await this.audioCtx.resume();
      await this.audioCtx.audioWorklet.addModule(
        new URL("./pcm-processor.js", import.meta.url).toString(),
      );
      const source = this.audioCtx.createMediaStreamSource(this.micStream);
      const node = new AudioWorkletNode(this.audioCtx, "pcm-16k");
      const session = this.session as {
        sendRealtimeInput: (input: unknown) => void;
      };
      node.port.onmessage = (event: MessageEvent) => {
        if (this.stopped) return;
        const bytes = new Uint8Array(event.data as ArrayBuffer);
        session.sendRealtimeInput({
          audio: { data: bytesToBase64(bytes), mimeType: "audio/pcm;rate=16000" },
        });
      };
      source.connect(node);
      // The worklet only forwards mic audio to the Live session; route its
      // (silent) output through a muted gain so the graph keeps pulling.
      const mute = this.audioCtx.createGain();
      mute.gain.value = 0;
      node.connect(mute);
      mute.connect(this.audioCtx.destination);
    } catch {
      this.events.onError("Microphone access was blocked. Allow the microphone and try again.");
    }
  }

  async stop(): Promise<void> {
    this.stopped = true;
    try {
      const s = this.session as { close?: () => void } | null;
      s?.close?.();
    } catch {
      /* already closed */
    }
    this.micStream?.getTracks().forEach((t) => t.stop());
    await this.audioCtx?.close().catch(() => undefined);
    await this.playCtx?.close().catch(() => undefined);
    this.playQueue = [];
    this.events.onState("idle");
  }
}
