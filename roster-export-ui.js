function showRosterExportButton() {
  const open = byId('open-roster-export');
  open.hidden = !adminPage || !admin;
  byId('export-all-rosters').hidden = open.hidden;
}

if (adminPage) {
  const dialog = byId('roster-export');
  const list = byId('roster-export-list');
  const state = byId('roster-export-status');
  const filter = byId('roster-export-filter');
  const selected = new Set();
  let available = [];
  const nicknameResult = byId('roster-export-copy-result');
  const nicknameText = byId('roster-export-copy');
  const copyButtons = [
    ['roster-export-incomplete', 2, '微信昵称'],
    ['roster-export-review', 1, '微信昵称'],
    ['roster-export-wechat-ids', null, '微信号'],
  ];
  const copyLabel = byId('roster-export-copy-label');
  byId('roster-export-copy-again').onclick = async () => {
    try {
      await navigator.clipboard.writeText(nicknameText.value);
      state.textContent = '已复制' + copyLabel.dataset.field + '。';
    } catch {
      nicknameText.focus();
      nicknameText.select();
      state.textContent = '请长按名单，选择「全选」后复制。';
    }
  };
  dialog.addEventListener('close', () => {
    nicknameResult.hidden = true;
    nicknameText.value = '';
  });
  function renderSelectionCount() {
    byId('roster-export-count').textContent = '已选 ' + selected.size + ' 个班';
  }
  function renderRosterExportClasses() {
    const visible = available.filter(group => group.status === filter.value)
      .sort((a,b) => a.exportCode.localeCompare(b.exportCode,'en',{numeric:true}));
    list.replaceChildren(...visible.map(group => {
      const label = el('label');
      const checkbox = el('input');
      checkbox.type = 'checkbox';
      checkbox.checked = selected.has(group.id);
      checkbox.onchange = () => {
        if (checkbox.checked) selected.add(group.id);
        else selected.delete(group.id);
        renderSelectionCount();
      };
      const times = group.schedule.map(s => days[s.day-1] + ' ' + s.start + '–' + s.end).join('、');
      label.append(checkbox, el('span', group.exportCode + ' · ' + group.name + ' · ' + group.level + ' · ' + times + ' · ' + group.occupied + ' 人'));
      return label;
    }));
    if (!visible.length) list.append(el('p','这个筛选下没有班级。'));
    renderSelectionCount();
  }
  function saveRosterDownload(blob, filename) {
    const href = URL.createObjectURL(blob);
    const link = el('a');
    link.href = href;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(href),30000);
  }
  async function getRosterDownload(path, options) {
    const response = await fetch('/api/admin/rosters/' + path, options ? {
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(options),
    } : undefined);
    if (!response.ok) throw new Error((await response.json()).message || '导出失败，请重试。');
    const disposition = response.headers.get('Content-Disposition');
    const encodedName = disposition?.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
    const filename = encodedName ? decodeURIComponent(encodedName) : disposition?.match(/filename="([^"]+)"/)?.[1] || 'rosters.xlsx';
    saveRosterDownload(await response.blob(),filename);
  }
  byId('open-roster-export').onclick = async () => {
    selected.clear();
    available = [];
    filter.value = 'locked';
    state.textContent = '正在读取班级…';
    renderRosterExportClasses();
    dialog.showModal();
    try {
      const result = await api('admin/rosters');
      available = result.groups;
      byId('roster-export-date').value = result.date;
      byId('roster-export-submission').value = result.submissionDate;
      state.textContent = '';
      byId('roster-holiday-years').textContent = '已核实的埃及公休日年份：' + (result.holidayYears.join('、') || '暂无');
      renderRosterExportClasses();
    } catch (error) { state.textContent = error.message; }
  };
  byId('export-all-rosters').onclick = async event => {
    const button = event.currentTarget;
    button.disabled = true;
    const previousLabel = button.textContent;
    button.textContent = '正在导出…';
    try { await getRosterDownload('all'); }
    catch (error) { notice(error.message); }
    finally { button.textContent = previousLabel; button.disabled = false; }
  };
  filter.onchange = renderRosterExportClasses;
  byId('roster-export-select').onclick = () => {
    for (const group of available) if (group.status === filter.value) selected.add(group.id);
    renderRosterExportClasses();
  };
  byId('roster-export-clear').onclick = () => { selected.clear(); renderRosterExportClasses(); };
  const mode = byId('roster-export-mode');
  mode.onchange = () => { byId('roster-export-include-label').hidden = mode.value === 'split'; };
  async function downloadRoster(event, summaryOnly) {
    const button = event.currentTarget;
    const date = byId('roster-export-date');
    const variants = [...dialog.querySelectorAll('[name="roster-variant"]:checked')]
      .map(node => node.value).filter(value=>!summaryOnly || value!=='student');
    const split = mode.value === 'split';
    const includeSummary = !split && byId('roster-export-include').checked;
    const submissionDate = byId('roster-export-submission').value;
    if (summaryOnly && !variants.length) { state.textContent = '送班汇总请选择学校英文版或学校阿语版。'; return; }
    if ((summaryOnly || (includeSummary && variants.some(value=>value!=='student'))) && !submissionDate) { state.textContent = '请选择送班日期。'; return; }
    if (!selected.size || !variants.length || !date.value) { state.textContent = '请选择班级、版本和拟开课日期。'; return; }
    const dates = id => byId(id).value.trim().split(/[\s,，、]+/).filter(Boolean);
    button.disabled = true;
    state.textContent = '正在生成 Excel…';
    try {
      await getRosterDownload(summaryOnly?'summary':'export',{ids:[...selected], variants, date:date.value,
        split, includeSummary, submissionDate, holidays:byId('roster-export-holidays').checked,
        skip:dates('roster-export-skip'),keep:dates('roster-export-keep')});
      state.textContent = '文件已生成。';
    } catch (error) { state.textContent = error.message; }
    finally { button.disabled = false; }
  }
  byId('roster-export-download').onclick = event => downloadRoster(event,false);
  byId('roster-export-summary').onclick = event => downloadRoster(event,true);
  for (const [id, status, field] of copyButtons) {
    byId(id).onclick = async () => {
      if (!selected.size) { state.textContent = '请先勾选班级。'; return; }
      nicknameResult.hidden = true;
      nicknameText.value = '';
      for (const [buttonId] of copyButtons) byId(buttonId).disabled = true;
      state.textContent = '正在读取' + field + '…';
      try {
        const path = status === null ? 'wechat-ids' : 'nicknames';
        const request = api('admin/rosters/' + path,{ids:[...selected],status});
        let clipboard;
        if (typeof ClipboardItem === 'function' && navigator.clipboard?.write) {
          // Safari requires starting the write during the tap, before awaiting the request.
          const content = request.then(({text}) => {
            if (!text || !dialog.open) throw new Error('没有可复制的名单。');
            return new Blob([text], {type:'text/plain'});
          });
          void content.catch(() => {});
          try {
            clipboard = navigator.clipboard.write([new ClipboardItem({'text/plain':content})])
              .then(() => true, () => false);
          } catch { /* The visible result remains available on unsupported browsers. */ }
        }
        const result = await request;
        if (!dialog.open) return;
        if (!result.text) { state.textContent = '所选班级没有符合条件的' + field + '。'; return; }
        copyLabel.dataset.field = field;
        copyLabel.textContent = field + '名单';
        nicknameText.value = result.text;
        nicknameResult.hidden = false;
        state.textContent = '名单已显示。可以点「复制这份名单」。';
        if (clipboard && await clipboard && dialog.open) state.textContent = '已复制' + copyLabel.dataset.field + '。';
      } catch (error) { state.textContent = error.message; }
      finally { for (const [buttonId] of copyButtons) byId(buttonId).disabled = false; }
    };
  }
}

