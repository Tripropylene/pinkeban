const classTimezones = (() => {
  const beijing = 'Asia/Shanghai';
  const key = 'pinke-class-time-zone';
  const dayMs = 86400000;
  const formatters = new Map();
  const cities = {
    'Asia/Shanghai': ['北京', 'Beijing', 'بكين'],
    'Africa/Cairo': ['开罗', 'Cairo', 'القاهرة'],
    'America/Edmonton': ['卡尔加里 / 埃德蒙顿', 'Calgary / Edmonton', 'كالغاري / إدمونتون'],
    'America/Toronto': ['多伦多', 'Toronto', 'تورونتو'],
    'America/Vancouver': ['温哥华', 'Vancouver', 'فانكوفر'],
    'America/Winnipeg': ['温尼伯', 'Winnipeg', 'وينيبيغ'],
    'America/Halifax': ['哈利法克斯', 'Halifax', 'هاليفاكس'],
    'America/St_Johns': ['圣约翰斯', 'St. John’s', 'سانت جونز'],
    'America/Regina': ['里贾纳', 'Regina', 'ريجاينا'],
    'America/Los_Angeles': ['洛杉矶', 'Los Angeles', 'لوس أنجلوس'],
    'America/New_York': ['纽约', 'New York', 'نيويورك'],
    'America/Chicago': ['芝加哥', 'Chicago', 'شيكاغو'],
    'America/Denver': ['丹佛', 'Denver', 'دنفر'],
    'Pacific/Auckland': ['奥克兰', 'Auckland', 'أوكلاند'],
    'Australia/Sydney': ['悉尼', 'Sydney', 'سيدني'],
    'Asia/Tokyo': ['东京', 'Tokyo', 'طوكيو'],
    'Asia/Kolkata': ['印度', 'India', 'الهند'],
    'Asia/Dubai': ['迪拜', 'Dubai', 'دبي'],
    'Asia/Riyadh': ['利雅得', 'Riyadh', 'الرياض'],
    'Europe/London': ['伦敦', 'London', 'لندن'],
    'Europe/Paris': ['巴黎', 'Paris', 'باريس'],
    'Etc/UTC': ['协调世界时', 'UTC', 'التوقيت العالمي'],
  };
  const localeIndex = lang => lang === 'ar' ? 2 : lang === 'en' ? 1 : 0;
  function validZone(zone) {
    if (!zone) return false;
    try { new Intl.DateTimeFormat('en', {timeZone: zone}); return true; } catch { return false; }
  }
  function deviceZone() {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return validZone(zone) ? zone : beijing;
  }
  function preference() {
    try { return localStorage.getItem(key) || ''; } catch { return ''; }
  }
  let selected = preference();
  function current() { return validZone(selected) ? selected : deviceZone(); }
  function label(zone, lang) {
    return cities[zone]?.[localeIndex(lang)] ?? zone.split('/').at(-1).replaceAll('_', ' ');
  }
  function wallTime(instant, zone) {
    // Alberta and most of B.C. skip the November 2026 fallback.
    // Keep these cities accurate on devices with older regional time-zone data.
    if (zone === 'America/Edmonton' && instant >= Date.UTC(2026, 10, 1, 8)) zone = 'Etc/GMT+6';
    if (zone === 'America/Vancouver' && instant >= Date.UTC(2026, 10, 1, 9)) zone = 'Etc/GMT+7';
    if (!formatters.has(zone)) {
      formatters.set(zone, new Intl.DateTimeFormat('en-GB', {
        timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
      }));
    }
    const fields = Object.fromEntries(formatters.get(zone).formatToParts(instant).map(part => [part.type, part.value]));
    const date = Date.UTC(+fields.year, +fields.month - 1, +fields.day);
    return {date, day: new Date(date).getUTCDay() || 7, time: fields.hour + ':' + fields.minute};
  }
  const minutes = time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  function occurrence(slot, zone, reference = Date.now()) {
    const source = wallTime(reference, beijing);
    const distance = (slot.day - source.day + 7) % 7;
    // Stored slots are Beijing wall time (UTC+08:00 for contemporary schedules).
    let midnight = source.date + distance * dayMs - 8 * 3600000;
    if (midnight + minutes(slot.end) * 60000 <= Number(reference)) midnight += 7 * dayMs;
    const start = wallTime(midnight + minutes(slot.start) * 60000, zone);
    const end = wallTime(midnight + minutes(slot.end) * 60000, zone);
    return {
      ...start, endDay: end.day, endTime: end.time, nextDay: end.date !== start.date,
      range: start.time + '–' + end.time,
    };
  }
  function zoneChoices(device, picked) {
    const supported = Intl.supportedValuesOf?.('timeZone') ?? [];
    const preferred = Object.keys(cities);
    return [...new Set([...preferred, device, picked, ...supported].filter(validZone))];
  }
  function mount(trigger, getLanguage, onChange) {
    const dialog = document.createElement('dialog');
    dialog.className = 'class-timezone-dialog';
    dialog.setAttribute('data-user-content', '');
    dialog.setAttribute('aria-labelledby', 'class-timezone-title');
    dialog.innerHTML = '<form method="dialog"><h2 id="class-timezone-title"></h2><label><span></span><input type="search" autocomplete="off" /></label><select></select><p class="subtle" role="status"></p><div class="timezone-actions"><button value="cancel" formnovalidate></button><button class="primary" value="apply"></button></div></form>';
    document.body.append(dialog);
    const form = dialog.querySelector('form');
    const search = dialog.querySelector('input');
    const list = dialog.querySelector('select');
    const status = dialog.querySelector('[role="status"]');
    let candidates;
    const strings = [
      ['显示时区', '搜索城市或时区', '随设备', '取消', '应用', '没有匹配的时区'],
      ['Display time zone', 'Search city or time zone', 'Device time zone', 'Cancel', 'Apply', 'No matching time zones'],
      ['المنطقة الزمنية للعرض', 'ابحث عن مدينة أو منطقة زمنية', 'توقيت الجهاز', 'إلغاء', 'تطبيق', 'لا توجد منطقة زمنية مطابقة'],
    ];
    const words = () => strings[localeIndex(getLanguage())];
    const refresh = () => {
      trigger.textContent = words()[0] + ' · ' + label(current(), getLanguage());
    };
    function filter() {
      const query = search.value.trim().toLowerCase().replaceAll('_', ' ');
      const previous = list.value;
      const automatic = words()[2] + ' · ' + label(deviceZone(), getLanguage());
      const matches = candidates.filter(zone => [zone, ...(cities[zone] ?? []), label(zone, getLanguage())]
        .join(' ').toLowerCase().replaceAll('_', ' ').includes(query));
      list.replaceChildren(...(!query ? [new Option(automatic, '')] : []),
        ...matches.map(zone => new Option(label(zone, getLanguage()) + ' · ' + zone, zone)));
      if (!query || matches.includes(previous)) list.value = previous;
      if (list.selectedIndex === -1 && list.options.length) list.selectedIndex = 0;
      status.textContent = list.options.length ? '' : words()[5];
      form.querySelector('[value="apply"]').disabled = !list.options.length;
    }
    trigger.addEventListener('click', () => {
      const [title, prompt, , cancel, apply] = words();
      dialog.querySelector('h2').textContent = title;
      dialog.querySelector('label span').textContent = prompt;
      list.setAttribute('aria-label', title);
      form.querySelector('[value="cancel"]').textContent = cancel;
      form.querySelector('[value="apply"]').textContent = apply;
      search.value = '';
      candidates = zoneChoices(deviceZone(), selected);
      filter();
      list.value = validZone(selected) ? selected : '';
      dialog.showModal();
    });
    search.addEventListener('input', filter);
    form.addEventListener('submit', event => {
      if (event.submitter?.value !== 'apply') return;
      event.preventDefault();
      selected = list.value;
      try { if (selected) localStorage.setItem(key, selected); else localStorage.removeItem(key); } catch {}
      dialog.close();
      refresh();
      onChange();
    });
    addEventListener('storage', event => {
      if (event.key !== key && event.key !== null) return;
      selected = preference();
      refresh();
      onChange();
    });
    refresh();
    return refresh;
  }
  return {beijing, current, label, occurrence, wallTime, mount};
})();
