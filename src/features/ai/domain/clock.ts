export const clockOf = (at: string, locale: string): string => {
  const when = new Date(at);
  if (Number.isNaN(when.getTime())) return '';

  try {
    return new Intl.DateTimeFormat(locale, {
      hour: '2-digit',
      minute: '2-digit',
    }).format(when);
  } catch {
    return `${String(when.getHours()).padStart(2, '0')}:${String(
      when.getMinutes(),
    ).padStart(2, '0')}`;
  }
};
