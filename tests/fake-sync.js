// Упрощённый сервер прогресса для проверок (запросы — как в src/js/36-cloud.js). Коды — вымышленные.
// const S = fakeSync(['ABCD2345']); S.handle(текст запроса) → { status, json }
function fakeSync(codes) {
  const users = new Map(codes.map((c) => [c, { rev: 0, data: null, off: false }]));
  return {
    users, requests: [],
    handle(text) {
      this.requests.push(text);
      const b = JSON.parse(text), u = users.get(b.code), no = (status, error, more) => ({ status, json: Object.assign({ ok: 0, error }, more) });
      if (b.app !== 'brv') return no(400, 'app');
      if (!/^[a-z0-9]{8,32}$/.test(b.device)) return no(400, 'device');
      if (!Number.isInteger(b.rev) || b.rev < 0) return no(400, 'rev-bad');
      if (!u) return no(404, 'code');
      if (u.off) return no(403, 'off');
      if (!('data' in b)) return { status: 200, json: { ok: 1, rev: u.rev, data: u.data } };
      if (typeof b.data !== 'string' || !/^BRV3\.[A-Za-z0-9_-]+$/.test(b.data) || b.data.length > 12000) return no(400, 'data-bad');
      if (b.rev !== u.rev) return no(409, 'rev', { rev: u.rev, data: u.data });
      u.rev++; u.data = b.data;
      return { status: 200, json: { ok: 1, rev: u.rev } };
    },
  };
}
module.exports = { fakeSync };
