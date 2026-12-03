# Employee and Department Microservices

Two Python HTTP services behind a single API gateway. Python 3 is the only requirement.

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