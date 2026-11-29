// Serves the e2e build (build-e2e/) as a single-page app on PORT (default 3000).
// Any *.localhost host works, so http://demo.localhost:3000 is the "demo" restaurant's
// site: the website picks its restaurant from the first label of the hostname.
const http = require("http");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..", "build-e2e");
const port = Number(process.env.PORT || 3000);
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon" };

if (!fs.existsSync(path.join(root, "index.html"))) {
  console.error("No build-e2e/: run `npm --prefix e2e run build-site` first.");
  process.exit(1);
}
http.createServer((req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url, "http://x").pathname);
  let file = path.normalize(path.join(root, urlPath));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, "index.html");
  res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
}).listen(port, "127.0.0.1", () => console.log(`e2e site on http://<slug>.localhost:${port}`));
