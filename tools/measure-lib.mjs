/*
 * 実ブラウザで測る道具（tools/measure-*.mjs）の共通処理。
 *
 * ページの中で測る部分（文字と地のコントラスト・タップ領域・横へのはみ出し）は、
 * 以前ここに手書きしていたが、艦隊で共通の測り方
 * （.claude/skills/giga-measure/scripts/inpage.mjs の scanPage）へ移した。
 * 手書きの側は、キャンバスから読んだ色をもう一度アルファで割っていた。
 * getImageData の値はすでに割ってあるので 2 度割りになり、半透明の地が実際より明るく出て、
 * コントラストを高く言いすぎていた（3.19 が 4.45 に化ける形。子どもには読めない文字が合格する）。
 * 測り方を直すときは、正本（GIGAyama.github.io/standards/skills/giga-measure/）の側を直すこと。
 */

/** 静的ファイルを配る簡易サーバ（CORS ヘッダー付き）。 */
/*
 * 配るディレクトリをそのまま出す小さなサーバ。
 *
 * intercept を渡すと、実ファイルを読む前に横取りできる（true を返したら応答済み）。
 * 「本体の js が 404 になったら何が起きるか」のように、
 * 壊れた配信を再現して測るために使う。
 */
export async function serveDir(dir, port, intercept) {
  const http = await import('node:http');
  const fs = await import('node:fs');
  const path = await import('node:path');
  const TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.webmanifest': 'application/manifest+json; charset=utf-8',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.map': 'application/json',
  };
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (intercept && intercept(url, res)) return;
    let file = path.join(dir, decodeURIComponent(url.pathname));
    if (url.pathname.endsWith('/')) file = path.join(file, 'index.html');
    if (!file.startsWith(dir)) { res.writeHead(403).end(); return; }
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404, { 'Content-Type': 'text/plain' }).end('not found'); return; }
      res.writeHead(200, {
        'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream',
        // crossorigin を付けた資産は CORS 応答でないとブラウザが弾く
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'no-store',
      });
      res.end(data);
    });
  });
  await new Promise((r) => server.listen(port, '127.0.0.1', r));
  return server;
}
