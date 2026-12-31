export const dateText = (n) =>
  n ? new Date(n).toLocaleString('zh-TW', { timeZone: 'Asia/Taipei', hour12: false }) : '';
export const columns = [
  '名次',
  '代號',
  '暱稱',
  '狀態',
  '分數',
  '耗時（秒）',
  '加入時間（台北）',
  '完成時間（台北）',
  '答對數',
  '場內識別碼',
];
export const cells = (r) => [
  r.rank ?? '',
  r.id,
  r.nick,
  r.status,
  r.score ?? '',
  r.duration == null ? '' : r.duration / 1000,
  dateText(r.joined),
  dateText(r.finished),
  r.finished ? r.score / 10 : '',
  r.tag,
];
export const csvCell = (value) => {
  const str = String(value);
  return '"' + (/^\s*[=+@-]/.test(str) ? "'" : '') + str.replaceAll('"', '""') + '"';
};
export async function save(room, rows, format) {
  const data = [
    ['配對碼', '時空名稱', '題庫', ...columns],
    ...rows.map((r) => [room.code, room.name, room.bank || 'classic', ...cells(r)]),
  ];
  const name = '成績-' + room.code + '.' + format;
  if (format === 'xlsx') {
    const { default: write } = await import('write-excel-file/browser');
    return write(
      data.map((row) =>
        row.map((value) => ({ value, type: typeof value === 'number' ? Number : String })),
      ),
    ).toFile(name);
  }
  const csv = data.map((row) => row.map(csvCell).join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
