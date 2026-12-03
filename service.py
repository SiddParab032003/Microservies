import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Lock


def create_server(host, port, resource):
    records = []
    lock = Lock()
    path = f"/{resource}"

    class Handler(BaseHTTPRequestHandler):
        def respond(self, status, data):
            body = json.dumps(data).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self):
            if self.path != path:
                self.respond(404, {"error": "Not found"})
                return
            with lock:
                self.respond(200, list(records))

        def do_POST(self):
            if self.path != path:
                self.respond(404, {"error": "Not found"})
                return
            try:
                length = int(self.headers.get("Content-Length", "0"))
                if length <= 0 or length > 1024 * 1024:
                    raise ValueError("Invalid content length")
                data = json.loads(self.rfile.read(length))
                if not isinstance(data, dict) or not isinstance(data.get("name"), str) or not data["name"].strip():
                    raise ValueError("A non-empty name is required")
            except (ValueError, UnicodeDecodeError):
                self.respond(400, {"error": "Expected a JSON object with a non-empty name"})
                return
            with lock:
                record = {"id": len(records) + 1, "name": data["name"].strip()}
                records.append(record)
            self.respond(201, record)

    return ThreadingHTTPServer((host, port), Handler)