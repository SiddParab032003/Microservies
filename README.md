# Employee and Department Microservices

Two Python HTTP services behind a single API gateway, with a React frontend. Python 3, Node.js 20.19+ (or 22.12+), and npm are required.

## Run

Start each process in a separate terminal:

```sh
python3 employee_service.py
```

```sh
python3 department_service.py
```

```sh
python3 gateway.py
```

The gateway listens on port 8000. Employee and department services listen on localhost ports 8001 and 8002, respectively. Set `PORT` on each process to change its listening port; also set `EMPLOYEE_PORT` or `DEPARTMENT_PORT` on the gateway when changing a backend port. The gateway also supports `EMPLOYEE_HOST` and `DEPARTMENT_HOST` (both default to `127.0.0.1`). The supplied backend launchers bind only to localhost.

Start the frontend in another terminal:

```sh
npm --prefix frontend install
npm --prefix frontend run dev
```

Open the URL printed by Vite (normally `http://localhost:5173`). The frontend sends requests to `/api`, and the Vite development server forwards them to the gateway on port 8000. To use a different gateway address, set `GATEWAY_URL` when starting Vite.

For a production frontend build, run `npm --prefix frontend run build`. Serve `frontend/dist` with a web server configured to proxy `/api/*` to the gateway, removing the `/api` prefix. Vite's development proxy is not included in the static build or preview server.

## Endpoints

Send requests to the gateway:

| Service | Method | URL | Purpose |
| --- | --- | --- | --- |
| Employees | GET | `http://localhost:8000/employees` | List employees |
| Employees | POST | `http://localhost:8000/employees` | Create an employee |
| Departments | GET | `http://localhost:8000/departments` | List departments |
| Departments | POST | `http://localhost:8000/departments` | Create a department |

POST requests require a JSON object with a non-empty `name`. For example:

```sh
curl -X POST http://localhost:8000/employees -H 'Content-Type: application/json' -d '{"name":"Alice"}'
curl http://localhost:8000/employees
curl -X POST http://localhost:8000/departments -H 'Content-Type: application/json' -d '{"name":"Engineering"}'
curl http://localhost:8000/departments
```

Data is stored in memory separately by each service and is lost when that service stops. The gateway returns 502 if a backend is unavailable. This example does not include authentication or persistent storage.

## Test

```sh
python3 -m unittest -v
```