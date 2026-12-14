/**
 * 불티 게임 점수 모으기 (구글 시트용)
 * 시트의 [확장 프로그램 → Apps Script]에 이 코드 전체를 붙여 넣고 "웹 앱"으로 배포하세요.
 * 시트 탭 '기록'에 모든 플레이가 한 줄씩, '이름변경'에 이름 바꾼 기록이 쌓여요.
 */
// ★ 처음 한 번: 위쪽 함수 목록에서 setup 을 고르고 [실행] → 권한 허용. 시트에 '기록', '이름변경' 탭이 생기면 성공이에요.
function setup() {
  tab_('기록', HEAD_REC);
  tab_('이름변경', HEAD_NAME);
  CacheService.getScriptCache().remove('site-on');
  Logger.log('게임 사이트 연결: ' + (siteOn_() ? '정상' : '안 됨'));
}

// 게임 사이트가 내려가면(삭제·비공개·Pages 끄기) 점수 받기도 자동으로 멈춰요. 10분마다 확인해요.
const GAME_SITE = 'https://idajin349-ui.github.io/SPARK-games/lb.js';
function siteOn_() {
  const c = CacheService.getScriptCache(), k = 'site-on';
  const v = c.get(k);
  if (v) return v === '1';
  let on = false;
  try { on = UrlFetchApp.fetch(GAME_SITE, { muteHttpExceptions: true, followRedirects: true }).getResponseCode() === 200; } catch (_) { on = false; }
  c.put(k, on ? '1' : '0', 600);
  return on;
}

const HEAD_REC = ['시각', '게임', '장소', '이름', '점수', '기기', '추가'];
const HEAD_NAME = ['시각', '기기', '이름'];

function tab_(name, head) {
  const ss = SpreadsheetApp.getActive();
  let s = ss.getSheetByName(name);
  if (!s) { s = ss.insertSheet(name); s.appendRow(head); s.setFrozenRows(1); }
  return s;
}
const clean_ = v => String(v == null ? '' : v).replace(/[\r\n\t]/g, ' ').replace(/^[=+\-@]/, "'").slice(0, 16);

function doPost(e) {
  if (!siteOn_()) return out_({ ok: false, off: true });
  const d = JSON.parse(e.postData.contents || '{}');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (d.type === 'name') {
      tab_('이름변경', HEAD_NAME).appendRow([new Date(), clean_(d.dev), clean_(d.name)]);
    } else {
      const score = Number(d.score);
      if (!isFinite(score)) return out_({ ok: false });
      tab_('기록', HEAD_REC).appendRow([new Date(), clean_(d.game), clean_(d.poster), clean_(d.name), score, clean_(d.dev), d.extra ? JSON.stringify(d.extra).slice(0, 200) : '']);
    }
  } finally { lock.releaseLock(); }
  return out_({ ok: true });
}

// ?game=15m&order=near&target=15  (near: 목표에 가까울수록 / asc: 작을수록 / desc: 클수록)
function doGet(e) {
  if (!siteOn_()) return out_({ rows: [], off: true });
  const p = e.parameter || {}, game = p.game || '', order = p.order || 'desc', target = Number(p.target || 0);
  const rec = tab_('기록', HEAD_REC).getDataRange().getValues().slice(1);
  const ren = tab_('이름변경', HEAD_NAME).getDataRange().getValues().slice(1);
  // 기기마다 가장 최근 이름 (기록 + 이름변경 중 늦은 것)
  const names = {}, at = {};
  const mark = (t, dev, n) => { t = +new Date(t); if (n && (!(dev in at) || t >= at[dev])) { at[dev] = t; names[dev] = n; } };
  rec.forEach(r => mark(r[0], r[5], r[3]));
  ren.forEach(r => mark(r[0], r[1], r[2]));
  const val = s => order === 'asc' ? s : order === 'near' ? Math.abs(s - target) : -s;
  const best = {};
  rec.forEach(r => {
    if (String(r[1]) !== game) return;
    const s = Number(r[4]), k = r[2] + '|' + r[5], v = val(s);
    if (!best[k] || v < best[k].v) best[k] = { p: String(r[2]), dev: String(r[5]), s: s, x: r[6] ? JSON.parse(r[6]) : null, v: v };
  });
  const rows = Object.values(best).sort((a, b) => a.v - b.v).slice(0, 300)
    .map(b => ({ p: b.p, n: names[b.dev] || '익명', s: b.s, x: b.x, dev: b.dev }));
  return out_({ rows: rows });
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
