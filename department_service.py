import os

from service import create_server


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8002"))
    server = create_server("127.0.0.1", port, "departments")
    print(f"Department service listening on port {port}", flush=True)
    server.serve_forever()