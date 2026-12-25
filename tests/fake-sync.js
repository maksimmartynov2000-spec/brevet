// Упрощённый сервер прогресса для проверок (запросы — как в src/js/36-cloud.js). Коды — вымышленные.
// const S = fakeSync(['ABCD2345']); S.handle(текст запроса) → { status, json }; S.handle(текст, true) — какие есть аккаунты (/v1/accounts).
// S.old = true — прежний сервер, без аккаунтов: на /v1/accounts отвечает 404, поле acc не замечает.
// users.get(код): rev, data — аккаунт 3 («Самостоятельно»), more[1], more[2] — остальные.
function fakeSync(codes) {
  const slot = () => ({ rev: 0, data: null, at: 0 });
  const users = new Map(codes.map((c) => [c, Object.assign(slot(), { off: false, more: { 1: slot(), 2: slot() } })]));
  return {
    users, requests: [], old: false,
    handle(text, list) {
      this.requests.push(text);
      const b = JSON.parse(text), user = users.get(b.code), no = (status, error, more) => ({ status, json: Object.assign({ ok: 0, error }, more) });
      if (list && this.old) return no(404, 'path');
      if (b.app !== 'brv') return no(400, 'app');
      const acc = this.old || b.acc === undefined ? 3 : b.acc, of = (a) => (a === 3 ? user : user.more[a]);
      if (![1, 2, 3].includes(acc)) return no(400, 'acc');
      if (!list && !/^[a-z0-9]{8,32}$/.test(b.device)) return no(400, 'device');
      if (!list && (!Number.isInteger(b.rev) || b.rev < 0)) return no(400, 'rev-bad');
      if (!user) return no(404, 'code');
      if (user.off) return no(403, 'off');
      if (list) return { status: 200, json: { ok: 1, acc: Object.fromEntries([1, 2, 3].map((a) => [a, of(a).data ? { updated: of(a).at || Date.now() } : null])) } };
      const u = of(acc);
      if (!('data' in b)) return { status: 200, json: { ok: 1, rev: u.rev, data: u.data } };
      if (typeof b.data !== 'string' || !/^BRV3\.[A-Za-z0-9_-]+$/.test(b.data) || b.data.length > 12000) return no(400, 'data-bad');
      if (b.rev !== u.rev) return no(409, 'rev', { rev: u.rev, data: u.data });
      u.rev++; u.data = b.data; u.at = Date.now();
      return { status: 200, json: { ok: 1, rev: u.rev } };
    },
  };
}
module.exports = { fakeSync };
