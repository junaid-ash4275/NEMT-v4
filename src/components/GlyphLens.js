import React, { useEffect, useId, useMemo, useState } from 'react';

const STORAGE_KEY = 'glyph-lens-v1';
const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2';
const PREVIEW_LIMIT = 80;
const FLAGGED_LIMIT = 150;
const MAX_CHARS = 12000;

const SAMPLE_TEXT = '\uFEFFPay\u00A0now\u200B — café \uFB01le';
const SAMPLE_OTHER = 'Pay now — café file';

const SPECIALS = {
  0x00: ['Null', 'control'],
  0x09: ['Tab', ''],
  0x0A: ['Line feed', ''],
  0x0D: ['Carriage return', ''],
  0x20: ['Space', ''],
  0x7F: ['Delete', 'control'],
  0xA0: ['No-break space', 'space'],
  0xAD: ['Soft hyphen', 'hidden'],
  0x85: ['Next line', 'control'],
  0x200B: ['Zero-width space', 'hidden'],
  0x200C: ['Zero-width non-joiner', 'hidden'],
  0x200D: ['Zero-width joiner', 'hidden'],
  0x200E: ['Left-to-right mark', 'bidi'],
  0x200F: ['Right-to-left mark', 'bidi'],
  0x2028: ['Line separator', 'control'],
  0x2029: ['Paragraph separator', 'control'],
  0x202A: ['Left-to-right embedding', 'bidi'],
  0x202B: ['Right-to-left embedding', 'bidi'],
  0x202C: ['Pop directional formatting', 'bidi'],
  0x202D: ['Left-to-right override', 'bidi'],
  0x202E: ['Right-to-left override', 'bidi'],
  0x2060: ['Word joiner', 'hidden'],
  0x2066: ['Left-to-right isolate', 'bidi'],
  0x2067: ['Right-to-left isolate', 'bidi'],
  0x2068: ['First strong isolate', 'bidi'],
  0x2069: ['Pop directional isolate', 'bidi'],
  0xFEFF: ['Byte order mark', 'hidden'],
  0x180E: ['Mongolian vowel separator', 'hidden'],
  0x3000: ['Ideographic space', 'space'],
  0x202F: ['Narrow no-break space', 'space'],
  0x205F: ['Medium mathematical space', 'space'],
  0x2013: ['En dash', ''],
  0x2014: ['Em dash', ''],
  0x2018: ['Left single quote', ''],
  0x2019: ['Right single quote', ''],
  0x201C: ['Left double quote', ''],
  0x201D: ['Right double quote', ''],
  0x2026: ['Ellipsis', ''],
  0xFB01: ['Ligature ﬁ, looks like fi', 'lookalike'],
  0xFB02: ['Ligature ﬂ, looks like fl', 'lookalike'],
};

const LOOKALIKE = {
  0x0410: 'Cyrillic А, looks like A',
  0x0412: 'Cyrillic В, looks like B',
  0x0415: 'Cyrillic Е, looks like E',
  0x041A: 'Cyrillic К, looks like K',
  0x041C: 'Cyrillic М, looks like M',
  0x041D: 'Cyrillic Н, looks like H',
  0x041E: 'Cyrillic О, looks like O',
  0x0420: 'Cyrillic Р, looks like P',
  0x0421: 'Cyrillic С, looks like C',
  0x0422: 'Cyrillic Т, looks like T',
  0x0425: 'Cyrillic Х, looks like X',
  0x0430: 'Cyrillic а, looks like a',
  0x0435: 'Cyrillic е, looks like e',
  0x043E: 'Cyrillic о, looks like o',
  0x0440: 'Cyrillic р, looks like p',
  0x0441: 'Cyrillic с, looks like c',
  0x0443: 'Cyrillic у, looks like y',
  0x0445: 'Cyrillic х, looks like x',
  0x0455: 'Cyrillic ѕ, looks like s',
  0x0456: 'Cyrillic і, looks like i',
  0x0458: 'Cyrillic ј, looks like j',
  0x04AE: 'Cyrillic Ү, looks like Y',
  0x04AF: 'Cyrillic ү, looks like y',
  0x0391: 'Greek Α, looks like A',
  0x0392: 'Greek Β, looks like B',
  0x0395: 'Greek Ε, looks like E',
  0x0397: 'Greek Η, looks like H',
  0x0399: 'Greek Ι, looks like I',
  0x039A: 'Greek Κ, looks like K',
  0x039C: 'Greek Μ, looks like M',
  0x039D: 'Greek Ν, looks like N',
  0x039F: 'Greek Ο, looks like O',
  0x03A1: 'Greek Ρ, looks like P',
  0x03A4: 'Greek Τ, looks like T',
  0x03A7: 'Greek Χ, looks like X',
  0x03BF: 'Greek ο, looks like o',
  0x0131: 'Dotless ı, looks like i',
};

const FLAG_LABEL = {
  hidden: 'Hidden',
  space: 'Space',
  bidi: 'Bidi',
  control: 'Control',
  lookalike: 'Lookalike',
  noncharacter: 'Invalid',
};

const EMPTY_REPORT = {
  graphemes: 0,
  codePoints: 0,
  bytes: 0,
  flagged: 0,
  preview: [],
  flaggedRows: [],
  hiddenPreview: 0,
  hiddenFlagged: 0,
  escapes: '',
  cleaned: '',
  compare: null,
};

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    return {
      text: typeof data.text === 'string' ? data.text.slice(0, MAX_CHARS) : '',
      other: typeof data.other === 'string' ? data.other.slice(0, MAX_CHARS) : '',
      flaggedOnly: data.flaggedOnly === true,
    };
  } catch {
    return null;
  }
}

function isNonCharacter(codePoint) {
  const tail = codePoint & 0xFFFF;
  return tail === 0xFFFE || tail === 0xFFFF || (codePoint >= 0xFDD0 && codePoint <= 0xFDEF);
}

function isCombining(codePoint) {
  return (codePoint >= 0x0300 && codePoint <= 0x036F)
    || (codePoint >= 0x1AB0 && codePoint <= 0x1AFF)
    || (codePoint >= 0x1DC0 && codePoint <= 0x1DFF)
    || (codePoint >= 0x20D0 && codePoint <= 0x20FF)
    || (codePoint >= 0xFE20 && codePoint <= 0xFE2F);
}

function isVariation(codePoint) {
  return (codePoint >= 0xFE00 && codePoint <= 0xFE0F) || (codePoint >= 0xE0100 && codePoint <= 0xE01EF);
}

function isEmoji(codePoint) {
  return (codePoint >= 0x1F300 && codePoint <= 0x1FAFF)
    || (codePoint >= 0x2600 && codePoint <= 0x27BF)
    || (codePoint >= 0x1F1E6 && codePoint <= 0x1F1FF);
}

function describe(char) {
  const codePoint = char.codePointAt(0);
  const special = SPECIALS[codePoint];
  if (special) return { name: special[0], flag: special[1] };
  if (isNonCharacter(codePoint)) return { name: 'Noncharacter', flag: 'noncharacter' };
  if (isCombining(codePoint)) return { name: 'Combining mark', flag: '' };
  if (isVariation(codePoint)) return { name: 'Variation selector', flag: '' };
  if (codePoint >= 0xFF01 && codePoint <= 0xFF5E) return { name: 'Fullwidth lookalike', flag: 'lookalike' };
  if (LOOKALIKE[codePoint]) return { name: LOOKALIKE[codePoint], flag: 'lookalike' };
  if (isEmoji(codePoint)) return { name: 'Emoji', flag: '' };

  try {
    if (/^\p{Cf}$/u.test(char)) return { name: 'Format character', flag: 'hidden' };
    if (/^\p{Cc}$/u.test(char)) return { name: 'Control', flag: 'control' };
    if (/^\p{Z}$/u.test(char)) {
      return codePoint === 0x20
        ? { name: 'Space', flag: '' }
        : { name: 'Unusual space', flag: 'space' };
    }
    if (/^\p{M}$/u.test(char)) return { name: 'Combining mark', flag: '' };
    if (/^\p{L}$/u.test(char)) return { name: 'Letter', flag: '' };
    if (/^\p{N}$/u.test(char)) return { name: 'Number', flag: '' };
    if (/^\p{P}$/u.test(char)) return { name: 'Punctuation', flag: '' };
    if (/^\p{S}$/u.test(char)) return { name: 'Symbol', flag: '' };
  } catch {
    // Unicode property escapes are unavailable.
  }

  return { name: 'Character', flag: '' };
}

function presentation(char, info) {
  const codePoint = char.codePointAt(0);
  if (codePoint === 0x20) return { glyph: '·', standIn: true };
  if (codePoint === 0x09) return { glyph: '⇥', standIn: true };
  if (codePoint === 0x0A || codePoint === 0x2028) return { glyph: '⏎', standIn: true };
  if (codePoint === 0x0D || codePoint === 0x2029) return { glyph: '␍', standIn: true };
  if (info.flag === 'space') return { glyph: '␣', standIn: true };
  if (info.flag === 'hidden' || info.flag === 'bidi' || info.flag === 'control' || info.flag === 'noncharacter') {
    return { glyph: '◌', standIn: true };
  }
  if (info.name === 'Combining mark') return { glyph: `\u25CC${char}`, standIn: false };
  return { glyph: char, standIn: false };
}

function formatPoint(codePoint) {
  return `U+${codePoint.toString(16).toUpperCase().padStart(4, '0')}`;
}

function utf8Of(char) {
  return [...new TextEncoder().encode(char)]
    .map((byte) => byte.toString(16).toUpperCase().padStart(2, '0'))
    .join(' ');
}

function isSkippable(char) {
  if (!char) return false;
  const { flag } = describe(char);
  return flag === 'hidden' || flag === 'bidi' || flag === 'space' || flag === 'control' || flag === 'noncharacter';
}

function cleanText(text) {
  let output = '';
  for (const char of text) {
    const { flag } = describe(char);
    if (flag === 'hidden' || flag === 'bidi' || flag === 'control' || flag === 'noncharacter') continue;
    output += flag === 'space' ? ' ' : char;
  }
  return output;
}

function toJsString(text) {
  let body = '';
  for (const char of text) {
    const codePoint = char.codePointAt(0);
    if (codePoint === 0x5C) body += '\\\\';
    else if (codePoint === 0x27) body += "\\'";
    else if (codePoint === 0x0A) body += '\\n';
    else if (codePoint === 0x0D) body += '\\r';
    else if (codePoint === 0x09) body += '\\t';
    else if (codePoint >= 0x20 && codePoint <= 0x7E) body += char;
    else if (codePoint <= 0xFFFF) body += `\\u${codePoint.toString(16).padStart(4, '0')}`;
    else body += `\\u{${codePoint.toString(16)}}`;
  }
  return `'${body}'`;
}

function countGraphemes(text) {
  if (!text) return 0;
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
      let count = 0;
      const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
      for (const part of segmenter.segment(text)) {
        if (part) count += 1;
      }
      return count;
    }
  } catch {
    // Fall back to code points.
  }
  return [...text].length;
}

function safeNormalize(text, form) {
  try {
    return text.normalize(form);
  } catch {
    return null;
  }
}

function firstDifference(left, right) {
  const a = [...left];
  const b = [...right];
  const limit = Math.min(a.length, b.length);
  for (let index = 0; index < limit; index += 1) {
    if (a[index] !== b[index]) {
      return { index, kind: 'char', left: a[index], right: b[index] };
    }
  }
  return { index: limit, kind: 'length', extra: a.length - b.length };
}

function describeChar(char) {
  if (!char) return 'the end of the text';
  const codePoint = char.codePointAt(0);
  return `${formatPoint(codePoint)} ${describe(char).name}`;
}

function describeDiff(left, right) {
  const diff = firstDifference(left, right);
  if (diff.kind === 'length') {
    const side = diff.extra > 0 ? 'This text' : 'The comparison';
    const count = Math.abs(diff.extra);
    return `${side} is ${count.toLocaleString()} code point${count === 1 ? '' : 's'} longer after ${diff.index.toLocaleString()} matching.`;
  }
  return `First difference at position ${(diff.index + 1).toLocaleString()}: ${describeChar(diff.left)} versus ${describeChar(diff.right)}.`;
}

function buildCompare(left, right) {
  if (left === right) {
    return {
      same: true,
      summary: 'Every code point matches, including hidden characters.',
      hints: [],
    };
  }

  const cleanedLeft = cleanText(left);
  const cleanedRight = cleanText(right);
  const hints = [];

  if (cleanedLeft === cleanedRight) {
    hints.push('They match once hidden characters are removed and unusual spaces become normal spaces.');
  } else {
    const nfcLeft = safeNormalize(cleanedLeft, 'NFC');
    const nfcRight = safeNormalize(cleanedRight, 'NFC');
    if (nfcLeft !== null && nfcLeft === nfcRight) {
      hints.push('After cleaning, they match once letters are normalized to NFC.');
    } else {
      const nfkcLeft = safeNormalize(cleanedLeft, 'NFKC');
      const nfkcRight = safeNormalize(cleanedRight, 'NFKC');
      if (nfkcLeft !== null && nfkcLeft === nfkcRight) {
        hints.push('After cleaning, they match under NFKC, which expands characters such as ﬁ into fi.');
      }
    }
  }

  let summary = describeDiff(left, right);
  const raw = firstDifference(left, right);
  if (cleanedLeft !== cleanedRight && raw.kind === 'char' && isSkippable(raw.left)) {
    const next = firstDifference(cleanedLeft, cleanedRight);
    if (next.kind === 'char') {
      summary += ` After cleaning, the next difference is at position ${(next.index + 1).toLocaleString()}: ${describeChar(next.left)} versus ${describeChar(next.right)}.`;
    }
  }

  return { same: false, summary, hints };
}

function makeRow(char, index) {
  const info = describe(char);
  const shown = presentation(char, info);
  return {
    index,
    glyph: shown.glyph,
    standIn: shown.standIn,
    point: formatPoint(char.codePointAt(0)),
    utf8: utf8Of(char),
    name: info.name,
    flag: info.flag,
  };
}

function inspect(text, other) {
  try {
    const preview = [];
    const flaggedRows = [];
    let codePoints = 0;
    let flagged = 0;

    for (const char of text) {
      const row = makeRow(char, codePoints);
      codePoints += 1;
      if (row.flag) {
        flagged += 1;
        if (flaggedRows.length < FLAGGED_LIMIT) flaggedRows.push(row);
      }
      if (preview.length < PREVIEW_LIMIT) preview.push(row);
    }

    return {
      graphemes: countGraphemes(text),
      codePoints,
      bytes: new TextEncoder().encode(text).length,
      flagged,
      preview,
      flaggedRows,
      hiddenPreview: Math.max(0, codePoints - preview.length),
      hiddenFlagged: Math.max(0, flagged - flaggedRows.length),
      escapes: text ? toJsString(text) : '',
      cleaned: cleanText(text),
      compare: other ? buildCompare(text, other) : null,
    };
  } catch {
    return EMPTY_REPORT;
  }
}

function clampText(value) {
  return value.length > MAX_CHARS ? value.slice(0, MAX_CHARS) : value;
}

export default function GlyphLens() {
  const labelId = useId();
  const saved = useMemo(() => loadSaved(), []);
  const [text, setText] = useState(() => saved?.text ?? '');
  const [other, setOther] = useState(() => saved?.other ?? '');
  const [flaggedOnly, setFlaggedOnly] = useState(() => saved?.flaggedOnly === true);
  const [status, setStatus] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ text, other, flaggedOnly }));
    } catch {
      // Ignore quota errors. The tool still works for this visit.
    }
  }, [text, other, flaggedOnly]);

  const report = useMemo(() => inspect(text, other), [text, other]);
  const rows = flaggedOnly ? report.flaggedRows : report.preview;
  const hiddenRows = flaggedOnly ? report.hiddenFlagged : report.hiddenPreview;

  const statCards = [
    { label: 'Graphemes', value: text ? report.graphemes.toLocaleString() : '—' },
    { label: 'Code points', value: text ? report.codePoints.toLocaleString() : '—' },
    { label: 'UTF-8 bytes', value: text ? report.bytes.toLocaleString() : '—' },
    { label: 'Flagged', value: text ? report.flagged.toLocaleString() : '—' },
  ];

  const updateText = (value) => {
    const next = clampText(value);
    setText(next);
    setStatus(next.length < value.length ? `Trimmed to ${MAX_CHARS.toLocaleString()} characters so the page stays responsive.` : '');
  };

  const updateOther = (value) => {
    const next = clampText(value);
    setOther(next);
    setStatus(next.length < value.length ? `Trimmed the comparison to ${MAX_CHARS.toLocaleString()} characters.` : '');
  };

  const copyValue = async (value, label) => {
    if (!value) {
      setStatus(`Nothing to copy yet.`);
      return;
    }
    try {
      await navigator.clipboard.writeText(value);
      setStatus(`${label} copied.`);
    } catch {
      setStatus('Clipboard is blocked in this browser. Select the text and copy it manually.');
    }
  };

  const applyClean = () => {
    const next = cleanText(text);
    if (!text) {
      setStatus('Paste some text first.');
      return;
    }
    if (next === text) {
      setStatus('Nothing hidden to remove.');
      return;
    }
    setText(next);
    setStatus('Hidden characters removed.');
  };

  const loadSample = () => {
    setText(SAMPLE_TEXT);
    setOther(SAMPLE_OTHER);
    setFlaggedOnly(false);
    setStatus('Sample loaded. The two lines look alike.');
  };

  return (
    <section aria-labelledby={labelId} className="max-w-7xl mx-auto my-12 p-6 md:p-8 bg-white rounded-3xl shadow-[0_20px_50px_rgba(217,119,6,0.08)] border border-gray-100 overflow-hidden relative">
      <div aria-hidden="true" className="absolute top-0 right-0 w-96 h-96 bg-amber-50 rounded-full blur-3xl opacity-80 -mr-32 -mt-32 pointer-events-none" />
      <div aria-hidden="true" className="absolute bottom-0 left-0 w-80 h-80 bg-orange-50 rounded-full blur-3xl opacity-70 -ml-24 -mb-24 pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-gray-100 gap-4">
        <div className="flex items-center gap-3">
          <div aria-hidden="true" className="w-10 h-10 shrink-0 rounded-2xl bg-gradient-to-tr from-amber-600 to-orange-500 flex items-center justify-center text-white shadow-md shadow-amber-600/20">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="7" />
              <line x1="21" y1="21" x2="16.5" y2="16.5" />
              <line x1="8" y1="11" x2="14" y2="11" />
            </svg>
          </div>
          <div>
            <h2 id={labelId} className="text-3xl font-extrabold text-gray-900 tracking-tight">Glyph Lens</h2>
            <p className="text-gray-500 text-sm font-medium mt-0.5">See the hidden characters that make two strings look the same and still not match</p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start shrink-0">
          <button type="button" onClick={loadSample} className={`rounded-xl border border-amber-200 bg-white px-4 py-2 text-sm font-bold text-amber-800 active:scale-95 transition-all ${FOCUS}`}>
            Sample
          </button>
          <button type="button" onClick={() => { setText(''); setOther(''); setStatus(''); }} className={`rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-bold text-gray-500 active:scale-95 transition-all ${FOCUS}`}>
            Clear
          </button>
        </div>
      </div>

      <div className="relative z-10 mt-5 grid grid-cols-2 lg:grid-cols-4 gap-3">
        {statCards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-amber-100 bg-amber-50/70 px-4 py-3 min-w-0">
            <div className={`text-lg sm:text-2xl font-black tabular-nums truncate ${card.label === 'Flagged' && report.flagged > 0 ? 'text-amber-700' : 'text-amber-950'}`}>{card.value}</div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-amber-800/80">{card.label}</div>
          </div>
        ))}
      </div>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
        <div className="lg:col-span-5 min-w-0 space-y-4">
          <div className="rounded-2xl border border-gray-100 bg-gray-50/80 p-4 md:p-5">
            <label htmlFor={`${labelId}-text`} className="text-sm font-semibold text-gray-600">Text</label>
            <textarea
              id={`${labelId}-text`}
              value={text}
              onChange={(event) => updateText(event.target.value)}
              placeholder="Paste a string that will not match…"
              spellCheck={false}
              autoComplete="off"
              rows={8}
              className={`mt-3 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-mono leading-6 text-gray-800 resize-y outline-none ${FOCUS}`}
            />
            <p className="mt-2 text-xs font-medium text-gray-400">Inspection stays in the browser. Nothing is uploaded.</p>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-4 md:p-5">
            <label htmlFor={`${labelId}-other`} className="text-sm font-semibold text-gray-600">Compare with</label>
            <textarea
              id={`${labelId}-other`}
              value={other}
              onChange={(event) => updateOther(event.target.value)}
              placeholder="Optional. Paste the string this should equal."
              spellCheck={false}
              autoComplete="off"
              rows={4}
              className={`mt-3 w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm font-mono leading-6 text-gray-800 resize-y outline-none ${FOCUS}`}
            />
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={flaggedOnly}
                onClick={() => setFlaggedOnly((value) => !value)}
                className={`rounded-xl px-3 py-2 text-xs font-bold active:scale-95 transition-all ${FOCUS} ${flaggedOnly ? 'bg-amber-600 text-white' : 'border border-gray-200 bg-white text-gray-600'}`}
              >
                Flagged only
              </button>
              <button type="button" onClick={applyClean} className={`rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-gray-600 active:scale-95 transition-all ${FOCUS}`}>
                Remove hidden
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 min-w-0 space-y-4">
          {report.compare ? (
            <div className={`rounded-2xl border px-4 py-3 ${report.compare.same ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50'}`}>
              <div className={`text-sm font-bold ${report.compare.same ? 'text-emerald-900' : 'text-amber-950'}`}>
                {report.compare.same ? 'Identical' : 'Not the same'}
              </div>
              <p className="mt-1 text-xs font-medium text-gray-700">{report.compare.summary}</p>
              {report.compare.hints.map((hint) => (
                <p key={hint} className="mt-1 text-xs font-medium text-gray-600">{hint}</p>
              ))}
            </div>
          ) : null}

          <div className="rounded-2xl border border-gray-100 bg-white p-4 md:p-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Code points</h3>
              {hiddenRows > 0 ? (
                <span className="text-[10px] font-bold uppercase tracking-widest text-amber-500">
                  {hiddenRows.toLocaleString()} more not shown
                </span>
              ) : null}
            </div>
            {rows.length ? (
              <div className="mt-3 overflow-auto max-h-80 rounded-xl border border-amber-100">
                <table className="w-full text-left text-xs">
                  <thead className="bg-amber-50 text-amber-950">
                    <tr>
                      <th className="px-3 py-2 font-bold whitespace-nowrap">#</th>
                      <th className="px-3 py-2 font-bold">Glyph</th>
                      <th className="px-3 py-2 font-bold whitespace-nowrap">Code point</th>
                      <th className="px-3 py-2 font-bold whitespace-nowrap">UTF-8</th>
                      <th className="px-3 py-2 font-bold">What it is</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row.index} className={`border-t border-amber-50 ${row.flag ? 'bg-amber-50/60' : ''}`}>
                        <td className="px-3 py-2 font-mono tabular-nums text-gray-400">{row.index + 1}</td>
                        <td className="px-3 py-2" title={row.name}>
                          <span className={row.standIn ? 'text-xs font-bold text-amber-700' : 'text-base text-gray-900'}>{row.glyph}</span>
                        </td>
                        <td className="px-3 py-2 font-mono text-gray-700 whitespace-nowrap">{row.point}</td>
                        <td className="px-3 py-2 font-mono text-gray-500 whitespace-nowrap">{row.utf8}</td>
                        <td className="px-3 py-2 text-gray-700">
                          <span className="inline-flex items-center gap-2">
                            <span>{row.name}</span>
                            {row.flag ? (
                              <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${row.flag === 'lookalike' || row.flag === 'space' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-700'}`}>
                                {FLAG_LABEL[row.flag]}
                              </span>
                            ) : null}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="mt-3 rounded-xl border border-dashed border-amber-100 px-4 py-10 text-center text-xs font-medium text-gray-400">
                {text && flaggedOnly ? 'Nothing hidden or lookalike in this text.' : 'Paste text to see every code point, including the ones that do not draw.'}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-slate-900 p-4 md:p-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-amber-300">JavaScript string</h3>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => copyValue(report.cleaned, 'Cleaned text')} disabled={!text} className={`rounded-lg px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-amber-300 hover:text-white disabled:opacity-40 ${FOCUS}`}>
                  Copy cleaned
                </button>
                <button type="button" onClick={() => copyValue(report.escapes, 'Escapes')} disabled={!report.escapes} className={`rounded-lg px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-amber-300 hover:text-white disabled:opacity-40 ${FOCUS}`}>
                  Copy
                </button>
              </div>
            </div>
            <pre className="mt-3 max-h-40 overflow-auto text-xs leading-6 font-mono text-amber-100 whitespace-pre-wrap break-all">
              {report.escapes || '// paste text to see its escapes'}
            </pre>
          </div>

          <p role="status" className="min-h-5 text-xs font-medium text-amber-800">{status}</p>
        </div>
      </div>

      <ul className="relative z-10 mt-6 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-medium text-gray-500">
        <li className="rounded-2xl border border-gray-100 bg-gray-50/80 px-4 py-3">Hidden marks such as zero-width spaces, byte-order marks, and bidi controls.</li>
        <li className="rounded-2xl border border-gray-100 bg-gray-50/80 px-4 py-3">Unusual spaces copied from the web, including no-break spaces.</li>
        <li className="rounded-2xl border border-gray-100 bg-gray-50/80 px-4 py-3">Letters from another script that look like Latin, plus ligatures such as ﬁ.</li>
      </ul>
    </section>
  );
}
