import type { Finding, InvalidReason, Measure } from './types';

/** Türkçe açıklamalar. Başka bir dil, aynı iki fonksiyonu veren ayrı bir dosya olur. */

const num = (x: number, digits = 1) =>
  x.toLocaleString('tr-TR', { minimumFractionDigits: digits, maximumFractionDigits: digits });

function offset(f: Extract<Finding, { status: 'measured' }>): string {
  const side = f.value < 0 ? 'erken' : 'geç';
  if (f.error < 0.5 && f.beatMs) return `${Math.round(f.error * f.beatMs)} ms ${side}`;
  return `${num(f.error, Number.isInteger(Math.round(f.error * 10) / 10) ? 0 : 1)} vuruş ${side}`;
}

export function explain(m: Measure, f: Finding, score: number): string {
  const full = score === 100;

  switch (m.type) {
    case 'startTiming':
      if (f.status === 'never') return 'B\'yi başlatmadın.';
      if (f.status === 'already') return 'B deneme başlamadan çalıyordu; phrase başında başlat.';
      return full ? 'B\'yi tam phrase başında başlattın.' : `B'yi ${offset(f)} başlattın; ${m.beat}. vuruşta bas.`;

    case 'tempoDiff':
      if (f.status !== 'measured') return 'Tempo ölçülemedi.';
      return full
        ? `Tempo oturdu: fark ${num(f.error, 2)} BPM.`
        : `Tempo farkı ortalama ${num(f.error, 2)} BPM; ${tempoFix(f)}.`;

    case 'phase':
      if (f.status !== 'measured') return 'Beat kayması ölçülemedi.';
      return full
        ? 'Beat\'ler üst üste kaldı.'
        : `B ${Math.round(f.error)} ms'ye kadar ${f.value > 0 ? 'geride kaldı; jog ile hafifçe ileri it' : 'öne geçti; jog ile hafifçe yavaşlat'}.`;

    case 'lowCut':
      if (f.status === 'never') return `${m.deck}'nın Low'unu kapatmadın; ${m.beat}. vuruşta kapat.`;
      if (f.status === 'already') return `${m.deck}'nın Low'u baştan kapalıydı; ${m.beat}. vuruşa kadar açık kalsın.`;
      return full
        ? `${m.deck}'nın basını tam ${m.beat}. vuruşta kapattın.`
        : `${m.deck}'nın basını ${offset(f)} kapattın; ${m.beat}. vuruş${f.value < 0 ? 'u bekle' : 'a hazır ol'}.`;

    case 'lowOpen':
      if (f.status === 'never') return `${m.deck}'nin Low'unu açmadın; ${m.beat}. vuruşta aç.`;
      if (f.status === 'already') return `${m.deck}'nin Low'u baştan açıktı; ${m.beat}. vuruşa kadar kapalı kalsın.`;
      return full
        ? `${m.deck}'nin basını tam ${m.beat}. vuruşta açtın.`
        : `${m.deck}'nin basını ${offset(f)} açtın; ${m.beat}. vuruş${f.value < 0 ? 'u bekle' : 'a hazır ol'}.`;

    case 'faderClose':
      if (f.status === 'never') return `${m.deck}'nın fader'ını kapatmadın; ${m.beat - 1}. vuruşun sonunda kapanmış olsun.`;
      if (f.status === 'already') return `${m.deck}'nın fader'ı baştan kapalıydı.`;
      return full
        ? `${m.deck} tam zamanında çıktı.`
        : `${m.deck}'nın fader'ı ${offset(f)} kapandı; ${m.beat - 1}. vuruşun sonunu hedefle.`;

    case 'fadeLength':
      if (f.status !== 'measured') return `${m.deck}'nın fader'ı hiç inmedi.`;
      return full
        ? `${m.deck}'nın fader'ını yavaşça indirdin.`
        : `Fader'ı ${m.beats} yerine ${num(f.value, 0)} vuruşta indirdin; daha yavaş indir.`;

    case 'filterReach':
      if (f.status === 'never') return `${m.deck}'nın filtresini yeterince açmadın; high-pass yönünde çevirmeye devam et.`;
      if (f.status === 'already') return `${m.deck}'nın filtresi baştan açıktı; ortadan başla.`;
      return full
        ? `Filtre ${m.beat}. vuruşa tam zamanında ulaştı.`
        : `Filtre hedefe ${offset(f)} ulaştı; hareketi ${m.beat}. vuruşa kadar ${f.value < 0 ? 'yay' : 'bitir'}.`;

    case 'filterJump':
      if (f.status !== 'measured') return `${m.deck}'nın filtresine dokunmadın.`;
      return full
        ? 'Filtreyi düzgün ve yavaş açtın.'
        : `Filtre bir vuruşta %${Math.round(f.value * 100)} sıçradı; daha eşit çevir.`;
  }
}

function tempoFix(f: Extract<Finding, { status: 'measured' }>): string {
  if (Math.abs(f.value) < f.error / 2) return 'pitch\'i bir yukarı bir aşağı oynatmak yerine sabit tut';
  return f.value > 0 ? 'B\'yi biraz yavaşlat' : 'B\'yi biraz hızlandır';
}

export function explainInvalid(reason: InvalidReason): string {
  return reason === 'noSync'
    ? 'Deneme ölçülemedi: iki deck birlikte yeterince çalmadı.'
    : 'Deneme sayılmadı: B\'nin fader\'ı kapalıydı, geçiş duyulmadı.';
}
