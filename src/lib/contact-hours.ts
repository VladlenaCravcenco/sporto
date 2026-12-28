/** Split legacy schedules without losing unrecognized text. */
export function splitContactHours(value: string, language: 'ro' | 'ru') {
  const saturdayPattern = language === 'ru'
    ? /(?:^|[\s,;]+)(?:суббота|сб)\.?\s*:?[ \t]*/i
    : /(?:^|[\s,;]+)(?:sâmbătă|sîmbătă|sambata|sâm|sam)\.?\s*:?[ \t]*/i;
  const saturday = saturdayPattern.exec(value);
  const weekdays = saturday ? value.slice(0, saturday.index) : value;
  const weekdayPattern = language === 'ru'
    ? /^(?:пн|понедельник)\s*[-–—]\s*(?:пт|пятница)\.?\s*:?[ \t]*/i
    : /^(?:luni|lu)\s*[-–—]\s*(?:vineri|vi)\.?\s*:?[ \t]*/i;
  return {
    weekdays: weekdays.trim().replace(weekdayPattern, '').trim(),
    saturday: saturday ? value.slice(saturday.index + saturday[0].length).trim() : '',
  };
}

export function formatContactHours(weekdays: string, saturday: string, language: 'ro' | 'ru') {
  return [
    weekdays.trim() ? `${language === 'ru' ? 'Пн–Пт' : 'Luni–Vineri'} ${weekdays.trim()}` : '',
    saturday.trim() ? `${language === 'ru' ? 'Сб' : 'Sâmbătă'} ${saturday.trim()}` : '',
  ].filter(Boolean).join('\n');
}
