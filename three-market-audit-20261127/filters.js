'use strict';
const query = document.querySelector('#query');
if (query) {
 const market = document.querySelector('#market');
 const kind = document.querySelector('#kind');
 const rows = [...document.querySelectorAll('tr[data-market]')];
 const searchable = rows.map(row => row.textContent.toLocaleLowerCase());
 let timer;
 function apply() {
  const needle = query.value.trim().toLocaleLowerCase(); let count = 0;
  rows.forEach((row, index) => {
   const show = (!market.value || row.dataset.market === market.value) && (!kind || !kind.value || row.dataset.kind === kind.value) && (!needle || searchable[index].includes(needle));
   row.hidden = !show; if (show) count++;
  });
  document.querySelector('#result-count').textContent = `显示 ${count} / ${rows.length} 条记录`;
 }
 query.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(apply, 200); });
 market.addEventListener('change', apply); if (kind) kind.addEventListener('change', apply); apply();
}
