// Телефони показуємо в міжнародному форматі: український номер завжди +380 XX XXX XXXX,
// хоч би як його ввели (067..., 380..., +38 (067)...). Номер іншої країни лишаємо як є.
const uaDigits = (raw: string): string | null => {
  const d = raw.replace(/\D/g, '');
  if (/^380\d{9}$/.test(d)) return d;
  if (/^80\d{9}$/.test(d)) return `3${d}`;
  if (/^0\d{9}$/.test(d)) return `38${d}`;
  return null;
};

export const phoneDisplay = (raw: string): string => {
  const d = uaDigits(raw);
  return d ? `+${d.slice(0, 3)} ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8)}` : raw.trim();
};

export const phoneHref = (raw: string): string => {
  const d = uaDigits(raw);
  return `tel:${d ? `+${d}` : raw.replace(/[^+\d]/g, '')}`;
};
