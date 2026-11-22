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
  function renderSelectionCount() {
    byId('roster-export-count').textContent = '已选 ' + selected.size + ' 个班';
  }
  function renderRosterExportClasses() {
    const visible = available.filter(group => group.status === filter.value);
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
      const times = group.schedule.map(s => '周' + days[s.day-1] + ' ' + s.start + '–' + s.end).join('、');
      label.append(checkbox, el('span', group.code + ' · ' + group.name + ' · ' + group.level + ' · ' + times + ' · ' + group.occupied + ' 人'));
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
    const filename = response.headers.get('Content-Disposition')?.match(/filename="([^"]+)"/)?.[1] || 'rosters.xlsx';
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
  byId('roster-export-download').onclick = async event => {
    const button = event.currentTarget;
    const date = byId('roster-export-date');
    const variants = [...dialog.querySelectorAll('[name="roster-variant"]:checked')].map(node => node.value);
    if (!selected.size || !variants.length || !date.value) { state.textContent = '请选择班级、版本和拟开课日期。'; return; }
    const dates = id => byId(id).value.trim().split(/[\s,，、]+/).filter(Boolean);
    button.disabled = true;
    state.textContent = '正在生成 Excel…';
    try {
      await getRosterDownload('export',{ids:[...selected], variants, date:date.value,
        split:byId('roster-export-mode').value==='split', holidays:byId('roster-export-holidays').checked,
        skip:dates('roster-export-skip'),keep:dates('roster-export-keep')});
      state.textContent = '文件已生成。';
    } catch (error) { state.textContent = error.message; }
    finally { button.disabled = false; }
  };
  for (const [id, status] of [['roster-export-incomplete',2],['roster-export-review',1]]) {
    byId(id).onclick = async () => {
      if (!selected.size) { state.textContent = '请先勾选班级。'; return; }
      const copy = byId('roster-export-copy');
      copy.hidden = true;
      copy.value = '';
      try {
        const result = await api('admin/rosters/nicknames',{ids:[...selected],status});
        if (!result.text) { state.textContent = '所选班级没有这个状态的学员。'; return; }
        try { await navigator.clipboard.writeText(result.text); state.textContent = '已复制微信昵称。'; }
        catch {
          copy.value = result.text;
          copy.hidden = false;
          copy.select();
          state.textContent = '请长按名单手动复制。';
        }
      } catch (error) { state.textContent = error.message; }
    };
  }
}

