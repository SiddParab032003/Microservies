import json
import os
from http.client import HTTPConnection, HTTPException
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit


def create_gateway(host, port, routes):
    class Handler(BaseHTTPRequestHandler):
        def error_response(self, status, message):
            body = json.dumps({"error": message}).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def forward(self):
            upstream = routes.get(urlsplit(self.path).path)
            if upstream is None:
                self.error_response(404, "Not found")
                return

            body = None
            headers = {}
            if self.command == "POST":
                try:
                    length = int(self.headers.get("Content-Length", "0"))
                    if length <= 0 or length > 1024 * 1024:
                        raise ValueError("Invalid content length")
                except ValueError:
                    self.error_response(400, "Invalid content length")
                    return
                body = self.rfile.read(length)
                headers["Content-Type"] = self.headers.get("Content-Type", "application/json")

            connection = HTTPConnection(*upstream, timeout=5)
            try:
                connection.request(self.command, self.path, body=body, headers=headers)
                response = connection.getresponse()
                response_body = response.read()
                status = response.status
                content_type = response.getheader("Content-Type", "application/json")
            except (OSError, HTTPException):
                self.error_response(502, "Service unavailable")
                return
            finally:
                connection.close()

            self.send_response(status)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(response_body)))
            self.end_headers()
            self.wfile.write(response_body)

        do_GET = forward
        do_POST = forward

    return ThreadingHTTPServer((host, port), Handler)


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8000"))
    routes = {
        "/employees": (os.environ.get("EMPLOYEE_HOST", "127.0.0.1"), int(os.environ.get("EMPLOYEE_PORT", "8001"))),
        "/departments": (os.environ.get("DEPARTMENT_HOST", "127.0.0.1"), int(os.environ.get("DEPARTMENT_PORT", "8002"))),
    }
    server = create_gateway("0.0.0.0", port, routes)
    print(f"API gateway listening on port {port}", flush=True)
    server.serve_forever()