export const key = [1, 2, 2, 1, 1, 2, 1, 1, 1, 2];
export const day = 86400000;
export class Invalid extends Error {}
export function check(ok, msg = '資料格式不正確') {
  if (!ok) throw new Invalid(msg);
}
export function joinable(s, now) {
  return !s.closed && now >= s.start && now < s.end;
}
export function answer(s, m, index, choice, now) {
  check(
    Number.isInteger(index) &&
      index >= 0 &&
      index < s.key.length &&
      Number.isInteger(choice) &&
      choice >= 0 &&
      choice < 4,
  );
  if (index < m.choices.length) {
    check(m.choices[index] === choice, '此題已作答，請重新載入');
    return m;
  }
  check(index === m.choices.length, '請按順序作答');
  check(now >= s.start && now < s.end + 600000, '完賽期限已過');
  const choices = [...m.choices, choice];
  const next = { ...m, choices };
  if (choices.length === s.key.length) {
    next.score = choices.filter((v, i) => v === s.key[i]).length * 10;
    next.finished = now;
    next.duration = now - m.joined;
  }
  return next;
}
export function rank(rows) {
  const sorted = rows.sort((a, b) => b.score - a.score || a.duration - b.duration);
  let place = 0;
  return sorted.map((r, i) => {
    if (!i || sorted[i - 1].score !== r.score || sorted[i - 1].duration !== r.duration) place = i + 1;
    return { ...r, rank: place };
  });
}
