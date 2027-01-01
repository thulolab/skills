from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from urllib.parse import urlsplit
import json
import mimetypes


class Handler(BaseHTTPRequestHandler):
    def reply(self):
        size = int(self.headers.get("content-length") or 0)
        body = self.rfile.read(size).decode() if size else ""
        origin = self.headers.get("x-asked-origin") or f"http://127.0.0.1:{self.server.server_port}"
        self.server.seen.append((self.command, origin + self.path, body))
        status, headers, content = self.server.answer(origin, self.path, body)
        self.send_response(status)
        for name, value in {"Content-Length": str(len(content)), **headers}.items():
            self.send_header(name, value)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(content)

    do_GET = do_POST = do_HEAD = reply

    def log_message(self, *_):
        pass


class Web(ThreadingHTTPServer):
    daemon_threads = True

    def __init__(self, b, *origins):
        super().__init__(("127.0.0.1", 0), Handler)
        self.seen, self.pages = [], {}
        self.address = f"http://127.0.0.1:{self.server_port}"
        self.thread = Thread(target=self.serve_forever, daemon=True)
        self.thread.start()
        b.hosts.update({origin: self.address for origin in origins})
        b.closers.append(self.stop)

    def page(self, url, body, status=200, kind="text/html; charset=utf-8"):
        self.pages[url] = (status, {"Content-Type": kind}, body.encode() if isinstance(body, str) else json.dumps(body).encode())

    def answer(self, origin, path, body):
        found = self.pages.get(origin + path) or self.pages.get(origin + urlsplit(path).path)
        return found or (404, {"Content-Type": "text/html"}, b"none")

    def stop(self):
        self.shutdown()
        self.server_close()
        self.thread.join()


class Site(Web):
    def __init__(self, b, folder, origin="https://example.test"):
        host = origin.split("://")[1]
        super().__init__(b, origin, f"http://{host}", f"https://www.{host}", f"http://www.{host}", "https://api.indexnow.org", "https://www.bing.com")
        self.root, self.origin, self.index_status = folder, origin, 200
        self.change = lambda path, status, headers, content: (status, headers, content)

    def answer(self, origin, path, body):
        if origin in ("https://api.indexnow.org", "https://www.bing.com"):
            return self.index_status, {}, b""
        if origin != self.origin:
            return 301, {"Location": self.origin + path}, b""
        return self.change(path, *self.serve(path))

    def serve(self, path):
        dist, name = (self.root / "dist").resolve(), path.split("?")[0]
        retired = self.root / "seo/retired-urls.json"
        moved = json.loads(retired.read_text()) if retired.exists() else {}
        if name in moved:
            return 301, {"Location": moved[name].removeprefix("moved to ")}, b""
        if name.endswith("/index.html"):
            return 301, {"Location": name.removesuffix("index.html")}, b""
        file = dist / name.strip("/")
        if file.is_dir():
            if not name.endswith("/"):
                return 301, {"Location": name + "/"}, b""
            file = file / "index.html"
        found = file.is_file() and file.name != "_headers"
        file = file if found else dist / "404.html"
        kind = mimetypes.guess_type(file.name)[0] or "application/octet-stream"
        return 200 if found else 404, {"Content-Type": kind + ("; charset=utf-8" if kind.startswith("text/") else ""), **self.shared()}, file.read_bytes()

    def shared(self):
        rules, inside = {}, False
        for line in (self.root / "dist/_headers").read_text().splitlines():
            if not line.startswith(" "):
                inside = line.strip() == "/*"
            elif inside:
                name, value = line.strip().split(": ", 1)
                rules[name] = value
        return rules
