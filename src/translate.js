import ui from './data/ar-ui.js';
import content from './data/ar-content.js';
import faq from './data/ar-faq.json';

const arabic = { ...ui, ...content, ...faq };
const dateWords = { Sun: 'الأحد', Mon: 'الاثنين', Tue: 'الثلاثاء', Wed: 'الأربعاء', Thu: 'الخميس', Fri: 'الجمعة', Sat: 'السبت', December: 'ديسمبر', Dec: 'ديسمبر' };
const digits = value => String(value).replace(/\d/g, digit => '٠١٢٣٤٥٦٧٨٩'[digit]);

export function translate(value, language = 'en') {
  if (value == null || language !== 'ar') return value;
  if (typeof value === 'number') return new Intl.NumberFormat('ar-EG').format(value);
  if (typeof value !== 'string') return value;
  if (arabic[value]) return arabic[value];
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T12:00:00Z`));
  }
  if (/^From EGP [\d,]+$/.test(value)) return `من ${digits(value.slice(9))} ج.م`;
  if (/^\d+ listings? ↗$/.test(value)) return `${digits(value.split(' ')[0])} فعالية ↗`;
  if (/^Round \d+$/.test(value)) return `الجولة ${digits(value.slice(6))}`;
  if (/^From \d+ Dec · \d+ dates$/.test(value)) return digits(value.replace('From', 'من').replace('Dec', 'ديسمبر').replace('dates', 'موعدًا'));
  if (/^(?:(?:Sun|Mon|Tue|Wed|Thu|Fri|Sat), )?\d{1,2} (?:Dec|December)(?: \d{4})? · \d{2}:\d{2}$/.test(value)) {
    return digits(value.replace(/\b(Sun|Mon|Tue|Wed|Thu|Fri|Sat|December|Dec)\b/g, word => dateWords[word]));
  }
  if (value.endsWith(' ↗')) return `${translate(value.slice(0, -2), language)} ↗`;
  if (value.includes(' · ')) return value.split(' · ').map(part => translate(part, language)).join(' · ');
  return value;
}
