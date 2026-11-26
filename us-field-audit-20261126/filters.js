const term = document.getElementById('query');
const cohort = document.getElementById('cohort');
const params = document.getElementById('params');
const count = document.getElementById('result-count');
const rows = Array.from(document.querySelectorAll('#urls tbody tr'), row => ({row, text: row.textContent.toLowerCase()}));

function filterRows() {
  const query = term.value.trim().toLowerCase();
  let visible = 0;
  for (const {row, text} of rows) {
    row.hidden = !text.includes(query) || (cohort.value !== '' && row.dataset.cohort !== cohort.value) ||
      (params.value !== '' && row.dataset.params !== params.value);
    if (!row.hidden) visible++;
  }
  count.textContent = visible ? `${visible} / ${rows.length} 条请求记录` : '没有符合条件的 URL';
}

term.addEventListener('input', filterRows);
cohort.addEventListener('change', filterRows);
params.addEventListener('change', filterRows);
filterRows();
