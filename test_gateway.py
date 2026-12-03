import json
import threading
import unittest
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from gateway import create_gateway
from service import create_server


class GatewayTests(unittest.TestCase):
    def setUp(self):
        self.services = [create_server("127.0.0.1", 0, resource) for resource in ("employees", "departments")]
        routes = {f"/{resource}": ("127.0.0.1", server.server_port)
                  for resource, server in zip(("employees", "departments"), self.services)}
        self.gateway = create_gateway("127.0.0.1", 0, routes)
        self.servers = [*self.services, self.gateway]
        self.threads = [threading.Thread(target=server.serve_forever, daemon=True) for server in self.servers]
        for thread in self.threads:
            thread.start()

    def tearDown(self):
        for server in self.servers:
            server.shutdown()
            server.server_close()
        for thread in self.threads:
            thread.join()

    def request(self, path, data=None):
        url = f"http://127.0.0.1:{self.gateway.server_port}{path}"
        request = Request(url, data=data, headers={"Content-Type": "application/json"})
        try:
            response = urlopen(request, timeout=2)
        except HTTPError as error:
            response = error
        with response:
            return response.status, json.load(response)

    def test_create_and_list_through_gateway(self):
        for resource in ("employees", "departments"):
            with self.subTest(resource=resource):
                path = f"/{resource}"
                self.assertEqual(self.request(path), (200, []))
                self.assertEqual(self.request(path, b'{"name":"Example"}'),
                                 (201, {"id": 1, "name": "Example"}))
                self.assertEqual(self.request(path), (200, [{"id": 1, "name": "Example"}]))
                self.assertEqual(self.request(path, b'{"name":""}')[0], 400)

    def test_unknown_route(self):
        self.assertEqual(self.request("/missing"), (404, {"error": "Not found"}))

    def test_unavailable_service(self):
        self.services[0].shutdown()
        self.services[0].server_close()
        self.assertEqual(self.request("/employees"), (502, {"error": "Service unavailable"}))