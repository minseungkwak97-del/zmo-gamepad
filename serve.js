const http = require("http"), fs = require("fs"), path = require("path");
const root = path.resolve(process.argv[2]), port = +process.argv[3] || 8765;
const types = { ".html":"text/html; charset=utf-8", ".css":"text/css", ".glb":"model/gltf-binary", ".js":"text/javascript", ".png":"image/png", ".gif":"image/gif", ".jpg":"image/jpeg", ".svg":"image/svg+xml" };
http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]); if (p === "/") p = "/index.html";
  const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); return res.end("nf"); }
  res.writeHead(200, { "Cache-Control": "no-store", "Content-Type": types[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
}).listen(port, () => console.log("up " + port));
