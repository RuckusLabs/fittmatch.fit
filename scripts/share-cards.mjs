import { createHash } from 'node:crypto';
import { isWebProfileVisible } from './profile-visibility.mjs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*-[1-9][0-9]*$/;
const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const text = (value, fallback = '') => typeof value === 'string' && value.trim() ? value.trim() : fallback;
const list = (value) => Array.isArray(value) ? value.filter((v) => typeof v === 'string' && v.trim()).slice(0, 3) : [];
const labels = { coach: 'Coach profile', job: 'Job opportunity', client: 'Gym & studio profile' };

// Accept only public presentation fields. Private account data never enters the card.
export function describeShareRecord({ type, identifier, data, example = false }) {
  if (!Object.hasOwn(labels, type) || typeof identifier !== 'string'
    || identifier.length > 80 || !(UUID.test(identifier) || (type !== 'job' && SLUG.test(identifier)))) {
    throw new Error('A valid profile slug or listing UUID is required.');
  }
  if (!data || typeof data !== 'object') throw new Error('Profile data is required.');
  if (!isWebProfileVisible({ type, data })) throw new Error('Profile unavailable.');
  let name, subtitle, city, badges;
  if (type === 'coach') {
    name = text(data.profiles?.full_name, 'Fitness coach');
    subtitle = text(data.title, list(data.specialties).join(' · ') || 'Fitness coach');
    city = text(data.profiles?.city);
    badges = [text(data.experience_band), list(data.certs).join(' · ')];
  } else if (type === 'job') {
    name = text(data.title, 'Fitness opportunity');
    subtitle = text(data.client_profiles?.company_name, 'Gym or studio');
    city = text(data.city, text(data.location_text));
    const low = Number(data.pay_min), high = Number(data.pay_max);
    const validLow = data.pay_min != null && Number.isFinite(low) && low >= 0;
    const validHigh = data.pay_max != null && Number.isFinite(high) && high >= 0;
    const money = (v) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(v);
    const range = validLow && validHigh && low !== high ? `${money(low)}–${money(high)}`
      : validLow ? `${money(low)}${validHigh ? '' : '+'}` : validHigh ? `Up to ${money(high)}` : '';
    const payLabel = { hourly: '/ hour', salary: '/ year' }[data.pay_type] || '';
    badges = [range ? `${range} ${payLabel}`.trim() : '', text(data.role_type)];
  } else {
    name = text(data.company_name, text(data.profiles?.full_name, 'Gym or studio'));
    subtitle = text(data.company_type, 'Gym & studio');
    city = text(data.profiles?.city);
    badges = [];
  }
  const descriptor = { type, identifier, example: !!example, label: labels[type], name, subtitle, city, badges: badges.filter(Boolean) };
  descriptor.title = `${name} · ${subtitle}`;
  descriptor.description = [city, ...descriptor.badges, example ? `Explore this example ${type === 'job' ? 'job' : 'profile'} on FittMatch.` : 'Discover your next fit on FittMatch.'].filter(Boolean).join(' · ');
  descriptor.url = `https://fittmatch.fit/${example ? 'examples' : 'p'}/${type}/${identifier}/`;
  return descriptor;
}

function lines(value, limit, count = 2) {
  const words = [...value.trim().split(/\s+/)].flatMap((word) => word.length > limit ? word.match(new RegExp(`.{1,${limit}}`, 'gu')) : [word]);
  const result = []; let current = '';
  for (const word of words) {
    if ((current + ' ' + word).trim().length > limit) { result.push(current); current = word; }
    else current = (current + ' ' + word).trim();
  }
  if (current) result.push(current);
  if (result.length > count) result[count - 1] = result[count - 1].slice(0, limit - 1).trimEnd() + '…';
  return result.slice(0, count);
}

// Photographs are preloaded and normalized by the media loader; no remote URL
// or filesystem path is interpreted by this renderer.
export function renderShareCard(descriptor, { image, imageType = 'image/jpeg', imageRevision = '' } = {}) {
  const d = descriptor;
  if (image && (!Buffer.isBuffer(image) || !['image/jpeg', 'image/png', 'image/webp'].includes(imageType))) throw new Error('Unsupported profile image.');
  const photo = image ? `data:${imageType};base64,${image.toString('base64')}` : null;
  const nameLines = lines(d.name, d.type === 'coach' ? 32 : 23);
  const subtitleLines = lines(d.subtitle, d.type === 'coach' ? 56 : 38);
  const label = escape(((d.example ? 'Example ' : '') + d.label).toUpperCase());
  const initials = d.name.split(/\s+/).slice(0,2).map(v => Array.from(v)[0]).join('').toUpperCase();
  let content;
  if (d.type === 'coach') {
    content = `${photo ? `<image href="${photo}" width="1200" height="630" preserveAspectRatio="xMidYMid slice"/>` : '<rect width="1200" height="630" fill="#111218"/>'}<rect width="1200" height="630" fill="url(#shade)"/><g transform="translate(54 39)"><g transform="scale(0.48)"><rect width="100" height="100" rx="23" fill="#ff3347"/><g transform="translate(10.98 32.7) scale(1.116)"><path d="M1.1647 28.8L10.48234 3.2L13.68234 0H34.39705L31.12132 9H17.94892L16.38384 13.3H29.55624L26.28051 22.3H13.10811L9.5776 32H4.3647Z" fill="#111218"/><path d="M24.98477 32L36.63182 0H44.51142L48.19662 10.125L60.26313 0H65.01712L68.21712 3.2L58.89948 28.8L55.69948 32H48.15717L53.44608 17.46885L44.13549 25.28136L40.57162 15.48972L34.56237 32Z" fill="white"/></g></g><path d="M0 28V4H17.5V9.75H6.5V14H15.6V19.6H6.5V28Z M19.8 28V10.6H26V28Z M19.44 5.5a3.46 3.35 0 1 1 6.92 0a3.46 3.35 0 1 1 -6.92 0Z M27.6 15.75V10.6H30.5V5.9H36.7V10.6H43.6V5.9H49.8V10.6H54.1V15.75H49.8V20.6C49.8 22.45 50.8 23.1 53.9 22.55V27.8C48.2 29 43.6 27.2 43.6 21.1V15.75H36.7V20.6C36.7 22.45 37.7 23.1 40.8 22.55V27.8C35.1 29 30.5 27.2 30.5 21.1V15.75Z M56.5 28V4H63.25L69.5 14.6L75.75 4H82.5V28H76.2V14.5L69.5 25L62.8 14.5V28Z M104.2 28H98.15V26.2Q96.5 28.45 93.05 28.45C88.2 28.45 84.6 24.7 84.6 19.3C84.6 13.95 88.2 10.15 93.05 10.15Q96.5 10.15 98.15 12.45V10.6H104.2Z M90.7 19.3C90.7 21.55 92.25 23.1 94.45 23.1C96.7 23.1 98.25 21.5 98.25 19.3C98.25 17.1 96.7 15.5 94.45 15.5C92.25 15.5 90.7 17.05 90.7 19.3Z M105.7 15.75V10.6H108.6V5.9H114.8V10.6H119.1V15.75H114.8V20.6C114.8 22.45 115.8 23.1 118.9 22.55V27.8C113.2 29 108.6 27.2 108.6 21.1V15.75Z M138.4 15.1L133.4 17.6Q132.25 15.6 130.15 15.6C127.95 15.6 126.4 17.1 126.4 19.3C126.4 21.5 127.95 23 130.15 23Q132.25 23 133.4 21L138.4 23.5Q135.9 28.45 130 28.45C124.35 28.45 120.3 24.55 120.3 19.3C120.3 14.05 124.35 10.15 130 10.15Q135.9 10.15 138.4 15.1Z M139.9 28V3H146.1V12.5Q147.95 10.15 151.45 10.15C155.65 10.15 158.25 12.9 158.25 17.65V28H152.05V19C152.05 16.9 151.15 15.9 149.3 15.9C147.35 15.9 146.1 17.2 146.1 19.35V28Z" transform="matrix(1 0 -0.14 1 62 8)" fill="#fff" fill-rule="evenodd"/></g><text x="1146" y="72" text-anchor="end" font-size="13" letter-spacing="2" fill="white">${label}</text>${nameLines.map((line,i)=>`<text x="54" y="${405+i*59}" font-family="Arial, sans-serif" font-size="58" font-weight="bold" fill="white">${escape(line)}</text>`).join('')}${subtitleLines.map((line,i)=>`<text x="54" y="${405+(nameLines.length-1)*59+46+i*28}" font-size="25" fill="white">${escape(line)}</text>`).join('')}<text x="54" y="${Math.min(562,405+(nameLines.length-1)*59+46+(subtitleLines.length-1)*28+38)}" font-size="19" fill="#eeeeee">${escape(d.city)}</text><text x="54" y="602" font-size="15" fill="#eeeeee">${escape(d.badges.join(' · '))}</text>`;
  } else {
    const width = 468;
    content = `<rect width="1200" height="630" fill="#f9f9fa"/>${photo ? `<image href="${photo}" x="732" width="${width}" height="630" preserveAspectRatio="xMidYMid slice"/>` : `<rect x="732" width="${width}" height="630" fill="#f0f1f5"/><text x="966" y="337" text-anchor="middle" font-family="Arial, sans-serif" font-size="80" fill="#b41631">${escape(initials)}</text>`}<g transform="translate(54 39)"><g transform="scale(0.48)"><rect width="100" height="100" rx="23" fill="#ff3347"/><g transform="translate(10.98 32.7) scale(1.116)"><path d="M1.1647 28.8L10.48234 3.2L13.68234 0H34.39705L31.12132 9H17.94892L16.38384 13.3H29.55624L26.28051 22.3H13.10811L9.5776 32H4.3647Z" fill="#111218"/><path d="M24.98477 32L36.63182 0H44.51142L48.19662 10.125L60.26313 0H65.01712L68.21712 3.2L58.89948 28.8L55.69948 32H48.15717L53.44608 17.46885L44.13549 25.28136L40.57162 15.48972L34.56237 32Z" fill="white"/></g></g><path d="M0 28V4H17.5V9.75H6.5V14H15.6V19.6H6.5V28Z M19.8 28V10.6H26V28Z M19.44 5.5a3.46 3.35 0 1 1 6.92 0a3.46 3.35 0 1 1 -6.92 0Z M27.6 15.75V10.6H30.5V5.9H36.7V10.6H43.6V5.9H49.8V10.6H54.1V15.75H49.8V20.6C49.8 22.45 50.8 23.1 53.9 22.55V27.8C48.2 29 43.6 27.2 43.6 21.1V15.75H36.7V20.6C36.7 22.45 37.7 23.1 40.8 22.55V27.8C35.1 29 30.5 27.2 30.5 21.1V15.75Z M56.5 28V4H63.25L69.5 14.6L75.75 4H82.5V28H76.2V14.5L69.5 25L62.8 14.5V28Z M104.2 28H98.15V26.2Q96.5 28.45 93.05 28.45C88.2 28.45 84.6 24.7 84.6 19.3C84.6 13.95 88.2 10.15 93.05 10.15Q96.5 10.15 98.15 12.45V10.6H104.2Z M90.7 19.3C90.7 21.55 92.25 23.1 94.45 23.1C96.7 23.1 98.25 21.5 98.25 19.3C98.25 17.1 96.7 15.5 94.45 15.5C92.25 15.5 90.7 17.05 90.7 19.3Z M105.7 15.75V10.6H108.6V5.9H114.8V10.6H119.1V15.75H114.8V20.6C114.8 22.45 115.8 23.1 118.9 22.55V27.8C113.2 29 108.6 27.2 108.6 21.1V15.75Z M138.4 15.1L133.4 17.6Q132.25 15.6 130.15 15.6C127.95 15.6 126.4 17.1 126.4 19.3C126.4 21.5 127.95 23 130.15 23Q132.25 23 133.4 21L138.4 23.5Q135.9 28.45 130 28.45C124.35 28.45 120.3 24.55 120.3 19.3C120.3 14.05 124.35 10.15 130 10.15Q135.9 10.15 138.4 15.1Z M139.9 28V3H146.1V12.5Q147.95 10.15 151.45 10.15C155.65 10.15 158.25 12.9 158.25 17.65V28H152.05V19C152.05 16.9 151.15 15.9 149.3 15.9C147.35 15.9 146.1 17.2 146.1 19.35V28Z" transform="matrix(1 0 -0.14 1 62 8)" fill="#111218" fill-rule="evenodd"/></g><text x="54" y="154" font-size="13" letter-spacing="2" fill="#b41631">${label}</text>${nameLines.map((line,i)=>`<text x="54" y="${270+i*62}" font-family="Arial, sans-serif" font-size="56" font-weight="bold">${escape(line)}</text>`).join('')}${subtitleLines.map((line,i)=>`<text x="54" y="${270+(nameLines.length-1)*62+49+i*29}" font-size="23" fill="#323341">${escape(line)}</text>`).join('')}<text x="54" y="${270+(nameLines.length-1)*62+49+(subtitleLines.length-1)*29+42}" font-size="19" fill="#6e6b66">${escape(d.city)}</text><text x="54" y="527" font-size="21" font-weight="bold" fill="#111218">${escape(d.badges.join(' · '))}</text><text x="54" y="591" font-size="15" fill="#5c5e6a">fittmatch.fit</text>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><defs><linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".2"/><stop offset=".35" stop-color="#000" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".94"/></linearGradient></defs><g font-family="Arial,sans-serif">${content}</g></svg>`;
  const hash = createHash('sha256').update(svg).update(imageRevision).digest('hex').slice(0,16);
  const imagePath = `/assets/social/${d.example ? 'examples/' : ''}${d.type}/${d.identifier}-${hash}.jpg`;
  return { svg, imagePath, imageUrl:`https://fittmatch.fit${imagePath}`, imageAlt:`${d.example ? 'Example ' : ''}${d.label}: ${d.name}, ${d.subtitle}${d.city ? ` in ${d.city}` : ''}${photo ? ', with profile photography' : ''}.` };
}

export function shareMetadata(d, card) {
  const meta = (key, value, property = true) => `<meta ${property ? 'property' : 'name'}="${key}" content="${escape(value)}">`;
  return `<title>${escape(d.title)} · FittMatch${d.example ? ' Example' : ''}</title>
${meta('description', d.description, false)}
${d.example ? meta('robots', 'noindex, follow', false) : ''}
<link rel="canonical" href="${escape(d.url)}">
${meta('og:type', 'website')}
${meta('og:site_name', 'FittMatch')}
${meta('og:locale', 'en_US')}
${meta('og:title', d.title)}
${meta('og:description', d.description)}
${meta('og:url', d.url)}
${meta('og:image', card.imageUrl)}
${meta('og:image:secure_url', card.imageUrl)}
${meta('og:image:type', 'image/jpeg')}
${meta('og:image:width', '1200')}
${meta('og:image:height', '630')}
${meta('og:image:alt', card.imageAlt)}
${meta('twitter:card', 'summary_large_image', false)}
${meta('twitter:title', d.title, false)}
${meta('twitter:description', d.description, false)}
${meta('twitter:image', card.imageUrl, false)}
${meta('twitter:image:alt', card.imageAlt, false)}`;
}

export { escape };
