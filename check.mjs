// notices.json 검사. 실행: node check.mjs  (틀리면 이유를 적고 종료 코드 1)
import { readFileSync } from 'node:fs';
const bad = [], no = (w, m) => bad.push(`${w}: ${m}`);
const isDay = s => /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
const only = (w, o, keys) => Object.keys(o).filter(k => !keys.includes(k)).forEach(k => no(w, `모르는 칸 ${k}`));
const d = JSON.parse(readFileSync(new URL('notices.json', import.meta.url), 'utf8')), ids = new Set();
only('파일', d, ['day', 'certs']);
if (!isDay(d.day)) no('day', '확인한 날짜가 필요함');
for (const c of d.certs) {
  only(c.key, c, ['key', 'names', 'url', 'rounds']);
  if (!c.key || !c.names?.length || !/^https:\/\//.test(c.url)) no(c.key, 'key, names, url 필요');
  for (const r of c.rounds) {
    only(r.id, r, ['id', 'name', 'conf', 'source', 'events']);
    if (!r.id?.startsWith(c.key + '-') || ids.has(r.id)) no(r.id, `id 는 ${c.key}- 로 시작하고 겹치지 않아야 함`);
    ids.add(r.id);
    if (!['sure', 'news'].includes(r.conf)) no(r.id, 'conf 는 sure 또는 news');
    if (!/^https:\/\//.test(r.source || '')) no(r.id, 'source 주소 필요');
    if (!r.events?.some(e => e.kind === '시험')) no(r.id, '시험 일정 필요');
    for (const e of r.events || []) {
      const w = `${r.id} ${e.kind} ${e.label || ''}`;
      only(w, e, ['kind', 'label', 'start', 'end', 'time']);
      if (!['접수', '시험', '발표'].includes(e.kind)) no(w, 'kind 는 접수, 시험, 발표');
      if (!isDay(e.start) || e.end && (!isDay(e.end) || e.end < e.start)) no(w, '날짜 형식이나 순서가 틀림');
      if (e.time && !/^\d\d:\d\d$/.test(e.time)) no(w, 'time 은 HH:MM');
    }
  }
}
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log(`정상: 자격증 ${d.certs.length}개, 회차 ${ids.size}개, ${d.day} 확인`);
