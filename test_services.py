import json
import threading
import unittest
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from service import create_server


class ServiceTests(unittest.TestCase):
    def setUp(self):
        self.servers = [create_server("127.0.0.1", 0, resource) for resource in ("employees", "departments")]
        self.threads = [threading.Thread(target=server.serve_forever, daemon=True) for server in self.servers]
        for thread in self.threads:
            thread.start()

    def tearDown(self):
        for server in self.servers:
            server.shutdown()
            server.server_close()
        for thread in self.threads:
            thread.join()

    def request(self, server, path, data=None):
        url = f"http://127.0.0.1:{server.server_port}{path}"
        request = Request(url, data=data, headers={"Content-Type": "application/json"})
        try:
            response = urlopen(request, timeout=2)
        except HTTPError as error:
            response = error
        with response:
            return response.status, json.load(response)

    def test_create_and_list_each_resource(self):
        for server, resource in zip(self.servers, ("employees", "departments")):
            with self.subTest(resource=resource):
                path = f"/{resource}"
                self.assertEqual(self.request(server, path), (200, []))
                self.assertEqual(self.request(server, path, b'{"name":"Example"}'),
                                 (201, {"id": 1, "name": "Example"}))
                self.assertEqual(self.request(server, path), (200, [{"id": 1, "name": "Example"}]))

    def test_invalid_input_and_unknown_path(self):
        for server, resource in zip(self.servers, ("employees", "departments")):
            with self.subTest(resource=resource):
                self.assertEqual(self.request(server, f"/{resource}", b'{"name":""}')[0], 400)
                self.assertEqual(self.request(server, f"/{resource}", b'not json')[0], 400)
                self.assertEqual(self.request(server, "/missing")[0], 404)