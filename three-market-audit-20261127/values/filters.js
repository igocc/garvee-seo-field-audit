'use strict';
const query = document.querySelector('#query');
if (query) {
  const rows = [...document.querySelectorAll('tr[data-filter]')];
  const text = rows.map(row => [row.closest('details.schema-module')?.dataset.moduleTitle || '', ...[...row.cells].slice(0, 4).map(cell => cell.textContent)].join(' ').toLocaleLowerCase());
  const market = document.querySelector('#market');
  const kind = document.querySelector('#kind');
  const result = document.querySelector('#result');
  const attention = new Set(['错误', '不同', '缺失', '不同页面', '格式待核对', '待核对']);
  let timer;
  let filtering = false;
  let priorOpen = new Map();
  const sections = [...document.querySelectorAll('details.schema-module, details.group')];
  const apply = () => {
    const needle = query.value.trim().toLocaleLowerCase();
    const selected = result.value;
    const active = Boolean(needle || selected || market?.value || kind?.value);
    if (active && !filtering) priorOpen = new Map(sections.map(section => [section, section.open]));
    let count = 0;
    rows.forEach((row, index) => {
      const state = row.dataset.status;
      const matchesResult = !selected || (selected === 'attention' ? attention.has(state) : selected === '未取得' ? ['未取得', '未绑定'].includes(state) : state === selected);
      const matches = (!market?.value || row.dataset.market === market.value) && (!kind?.value || row.dataset.kind === kind.value) && matchesResult && (!needle || text[index].includes(needle));
      row.hidden = !matches;
      if (matches) count++;
    });
    for (const section of sections) {
      const visible = section.querySelector('tr[data-filter]:not([hidden])');
      section.hidden = !visible;
      if (visible && active) section.open = true;
      else if (!active && filtering) section.open = priorOpen.get(section) ?? false;
    }
    for (const section of document.querySelectorAll('details.schema-empty')) section.hidden = active;
    filtering = active;
    document.querySelector('#count').textContent = `显示 ${count} / ${rows.length} 条记录`;
  };
  query.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(apply, 180); });
  for (const control of [market, kind, result]) control?.addEventListener('change', apply);
  apply();
}
