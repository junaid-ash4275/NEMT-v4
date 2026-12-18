import React, { useId, useState } from 'react';

const FIELDS = [
  { key: 'utm_source', label: 'Source', placeholder: 'newsletter', required: true },
  { key: 'utm_medium', label: 'Medium', placeholder: 'email', required: true },
  { key: 'utm_campaign', label: 'Campaign', placeholder: 'winter_sale', required: true },
  { key: 'utm_term', label: 'Term (optional)', placeholder: 'running shoes' },
  { key: 'utm_content', label: 'Content (optional)', placeholder: 'header_button' },
];

const empty = { url: '', utm_source: '', utm_medium: '', utm_campaign: '', utm_term: '', utm_content: '' };
const example = { ...empty, url: 'https://example.com/shop?category=shoes#offers', utm_source: 'newsletter', utm_medium: 'email', utm_campaign: 'winter_sale' };
const fieldClass = 'mt-1 w-full rounded-lg border border-gray-300 bg-white p-2.5 text-gray-900 focus:border-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-200';

function buildLink(values) {
  if (!values.url.trim()) return { message: 'Enter your destination URL.' };
  let url;
  try {
    url = new URL(values.url.trim());
  } catch {
    return { message: 'Enter a complete HTTP or HTTPS URL.' };
  }
  if (!/^https?:\/\//i.test(values.url.trim()) || !['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    return { message: 'Use a complete HTTP or HTTPS URL without login credentials.' };
  }

  if (FIELDS.some(({ key, required }) => required && !values[key].trim())) {
    return { message: 'Enter a source, medium, and campaign.' };
  }

  for (const { key } of FIELDS) {
    const value = values[key].trim();
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  return { link: url.href };
}

export default function CampaignLinkBuilder() {
  const title = useId();
  const [values, setValues] = useState(empty);
  const [copyStatus, setCopyStatus] = useState(null);
  const { link, message } = buildLink(values);

  function change(key, value) {
    setValues((previous) => ({ ...previous, [key]: value }));
    setCopyStatus(null);
  }

  function loadExample() {
    setValues(example);
    setCopyStatus(null);
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setCopyStatus({ link, message: 'Link copied.' });
    } catch {
      setCopyStatus({ link, message: 'Clipboard unavailable. Select and copy the link manually.' });
    }
  }

  return (
    <section aria-labelledby={title}
      className="m-5 rounded-2xl bg-gradient-to-br from-orange-600 via-amber-600 to-rose-600 p-5 shadow-2xl sm:p-8">
      <div className="mx-auto max-w-3xl rounded-xl bg-white p-5 text-gray-800 shadow-xl sm:p-8">
        <header className="mb-5">
          <h2 id={title} className="text-3xl font-bold text-orange-800">Campaign Link Builder</h2>
          <p className="mt-1 text-sm text-gray-600">Add UTM tracking parameters to links for email, social posts, and campaigns.</p>
        </header>
        <label className="block text-sm font-semibold">
          Destination URL
          <input className={fieldClass} type="url" value={values.url} placeholder="https://example.com/shop"
            onChange={(event) => change('url', event.target.value)} />
        </label>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {FIELDS.map(({ key, label, placeholder, required }) => (
            <label key={key} className="block text-sm font-semibold">
              {label}
              <input className={fieldClass} value={values[key]} placeholder={placeholder} required={required}
                onChange={(event) => change(key, event.target.value)} />
            </label>
          ))}
        </div>
        <p className="mt-3 text-sm text-gray-600">Your entries replace existing UTM source, medium, campaign, term, and content tags. Other query parameters and the page fragment are retained.</p>
        <div className="mt-5 rounded-xl border border-orange-100 bg-orange-50 p-4">
          <label className="block text-sm font-semibold text-orange-900">
            Campaign URL
            <textarea className={`${fieldClass} resize-y break-all font-mono text-sm`} rows={3} value={link || ''}
              readOnly onFocus={(event) => event.target.select()} />
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={copyLink} disabled={!link}
              className="rounded-lg bg-orange-700 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-800 disabled:cursor-not-allowed disabled:opacity-50">Copy link</button>
            <button type="button" onClick={loadExample}
              className="rounded-lg border border-orange-200 bg-white px-4 py-2 text-sm font-semibold text-orange-800 hover:bg-orange-100">Try example</button>
          </div>
          <p role="status" className="mt-3 text-sm text-gray-700">{message || (copyStatus?.link === link ? copyStatus.message : 'Your campaign URL is ready.')}</p>
        </div>
      </div>
    </section>
  );
}
