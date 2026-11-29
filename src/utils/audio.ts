class SoundManager {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(value: boolean): void {
    this.muted = value;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  public playClick(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.05);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playSlash(isCrit: boolean): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Blade whoosh / strike tone
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isCrit ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(isCrit ? 620 : 440, now);
    osc.frequency.exponentialRampToValueAtTime(isCrit ? 190 : 140, now + 0.14);
    gain.gain.setValueAtTime(isCrit ? 0.16 : 0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);

    // Bright chime confirmation
    const notes = isCrit ? [523.25, 659.25, 783.99, 1046.5] : [523.25, 659.25];
    notes.forEach((freq, idx) => {
      const chime = ctx.createOscillator();
      const chimeGain = ctx.createGain();
      chime.type = 'sine';
      const t = now + 0.06 + idx * 0.05;
      chime.frequency.setValueAtTime(freq, t);
      chimeGain.gain.setValueAtTime(0.09, t);
      chimeGain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      chime.connect(chimeGain);
      chimeGain.connect(ctx.destination);
      chime.start(t);
      chime.stop(t + 0.19);
    });
  }

  public playMonsterHit(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.22);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playVictory(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const melody = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    melody.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.09;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.34);
    });
  }

  public playDefeat(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const melody = [392.0, 349.23, 311.13, 261.63];
    melody.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.13;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }
}

export const soundFx = new SoundManager();

export type SpeechAccent = 'zh-HK' | 'zh-TW';

export interface SpeechVoiceLike {
  name: string;
  lang: string;
  localService?: boolean;
  default?: boolean;
}

const MANDARIN_FEMALE_PRIORITY_KEYWORDS = [
  'hsiaochen',
  'hsiaoyu',
  'meijia',
  'mei-jia',
  'yating',
  'ya-ting',
  'hanhan',
  'google 國語',
  '國語（臺灣）',
  'xiaoxiao',
  'tingting',
  'ting-ting',
  'xiaoyi',
  'huihui',
  'yaoyao',
  'lili',
  'google 普通话',
  'female',
  '女',
];

const CANTONESE_FEMALE_PRIORITY_KEYWORDS = [
  'hiumaan',
  'hiugaai',
  'sinji',
  'sin-ji',
  'shuk',
  'google 粵語',
  'female',
  '女',
];

const MALE_VOICE_KEYWORDS = [
  'yunjhe',
  'yunjian',
  'yunxi',
  'yunyang',
  'yunfeng',
  'yunhao',
  'yunze',
  'wanlung',
  'kangkang',
  'zhiwei',
  'danny',
  'male',
  '男',
];

function normalizeLang(lang: string): string {
  return lang.replace(/_/g, '-').toLowerCase();
}

function isMaleVoiceName(name: string): boolean {
  const lower = name.toLowerCase();
  return MALE_VOICE_KEYWORDS.some((kw) => lower.includes(kw));
}

export function selectPreferredVoice<T extends SpeechVoiceLike>(
  voices: readonly T[],
  accent: SpeechAccent
): { voice: T | undefined; isExplicitFemale: boolean } {
  if (voices.length === 0) {
    return { voice: undefined, isExplicitFemale: false };
  }

  if (accent === 'zh-TW') {
    const scored = voices
      .map((voice) => {
        const lang = normalizeLang(voice.lang);
        const name = voice.name.toLowerCase();
        const isTw = lang === 'zh-tw' || lang.startsWith('zh-tw-') || lang === 'cmn-hant-tw';
        const isMandarin =
          isTw ||
          lang === 'zh-cn' ||
          lang.startsWith('zh-cn-') ||
          lang.startsWith('cmn') ||
          (lang.startsWith('zh') && !lang.includes('hk') && !lang.includes('yue'));

        if (!isMandarin) {
          return { voice, score: -1, isFemale: false };
        }

        if (isMaleVoiceName(voice.name)) {
          return { voice, score: 1, isFemale: false };
        }

        const femaleIdx = MANDARIN_FEMALE_PRIORITY_KEYWORDS.findIndex((kw) =>
          name.includes(kw)
        );
        const isExplicitFemale = femaleIdx !== -1;

        let score = isTw ? 100 : 60;
        if (isExplicitFemale) {
          score += 200 - femaleIdx * 5;
        }
        if (voice.localService === false) {
          // Online neural voices (e.g. Microsoft Online / Google) tend to be clearer
          score += 10;
        }
        return { voice, score, isFemale: isExplicitFemale };
      })
      .filter((item) => item.score >= 0)
      .sort((a, b) => b.score - a.score);

    if (scored.length > 0) {
      return { voice: scored[0].voice, isExplicitFemale: scored[0].isFemale };
    }
    return { voice: undefined, isExplicitFemale: false };
  }

  // zh-HK (Cantonese)
  const scoredHk = voices
    .map((voice) => {
      const lang = normalizeLang(voice.lang);
      const name = voice.name.toLowerCase();
      const isHk = lang === 'zh-hk' || lang.startsWith('zh-hk-') || lang.startsWith('yue');
      if (!isHk) {
        return { voice, score: -1, isFemale: false };
      }
      if (isMaleVoiceName(voice.name)) {
        return { voice, score: 1, isFemale: false };
      }
      const femaleIdx = CANTONESE_FEMALE_PRIORITY_KEYWORDS.findIndex((kw) =>
        name.includes(kw)
      );
      const isExplicitFemale = femaleIdx !== -1;
      let score = 100;
      if (isExplicitFemale) {
        score += 150 - femaleIdx * 5;
      }
      return { voice, score, isFemale: isExplicitFemale };
    })
    .filter((item) => item.score >= 0)
    .sort((a, b) => b.score - a.score);

  if (scoredHk.length > 0) {
    return { voice: scoredHk[0].voice, isExplicitFemale: scoredHk[0].isFemale };
  }

  return { voice: undefined, isExplicitFemale: false };
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  // Warm up browser voice list early
  window.speechSynthesis.getVoices();
}

export function formatSpeechText(text: string): string {
  return text
    .replace(/＿{2,}/g, '，空缺，')
    .replace(/＿/g, '，某字，')
    .trim();
}

export function speakIdiom(text: string, accent: SpeechAccent = 'zh-HK'): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const cleanedText = formatSpeechText(text);
    const utterance = new SpeechSynthesisUtterance(cleanedText);
    const voices = window.speechSynthesis.getVoices();
    const { voice: matched, isExplicitFemale } = selectPreferredVoice(voices, accent);

    utterance.lang = matched?.lang || accent;
    utterance.rate = 0.88;
    // If browser only provides an unlabeled fallback voice for Mandarin, gently brighten pitch toward a standard female register
    utterance.pitch = accent === 'zh-TW' ? (isExplicitFemale ? 1.02 : 1.12) : 1.0;

    if (matched) {
      utterance.voice = matched;
    }
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}
