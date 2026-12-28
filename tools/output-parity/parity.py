#!/usr/bin/env python3
"""Output parity harness: capture EpiSelector outputs from a throwaway stack and compare them with frozen references."""
from __future__ import annotations

import argparse
import datetime as dt
import difflib
import hashlib
import html
import json
import os
import re
import secrets
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
from decimal import Decimal
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]
FIXTURES = HERE / "fixtures"
REFERENCES = HERE / "references"
RUNS = HERE / "runs"
COMPOSE = HERE / "compose.yml"
E2E_RUNS = REPO / "frontend" / "e2e" / "runs"
UI_REFERENCE_NAME = "parity-reference"

FRONTEND_SURFACES = ["charts", "pdf", "markdown", "csv", "papaparse"]
SURFACES = ["r", "django", *FRONTEND_SURFACES, "ui"]

# Full-precision R numbers may differ only at floating-point rounding level.
RTOL = Decimal("1e-9")
ATOL = Decimal("1e-12")
# Must be identical however small the numeric difference: they define matched sets and pair assignments.
EXACT_KEYS = {"MatchingID", "prematch_cases", "prematch_controls", "postmatch_cases", "postmatch_controls"}
WEIGHT_KEY = "Matching weight"

PORTS = {"frontend": 3100, "r": 3421, "r_full": 3422}
IMAGE_ENV = {"r-backend": "PARITY_R_IMAGE", "django-backend": "PARITY_WEB_IMAGE", "frontend": "PARITY_FRONTEND_IMAGE"}
BUILD = {
    "r-backend": ("statistics", "backend/statistic_api", "Dockerfile"),
    "django-backend": ("web", "backend/django_backend", "Dockerfile"),
    "frontend": ("frontend", "frontend", "Dockerfile.prod"),
}

PROXY_VARS = {"http_proxy", "https_proxy", "all_proxy", "no_proxy"}
ENV = {k: v for k, v in os.environ.items() if k.lower() not in PROXY_VARS}
HTTP = urllib.request.build_opener(urllib.request.ProxyHandler({}))


class HarnessError(Exception):
    pass




def run(cmd, *, check=True, capture=True, env=None, timeout=900, cwd=None):
    result = subprocess.run(cmd, capture_output=capture, text=True, env=env or ENV, timeout=timeout, cwd=cwd)
    if check and result.returncode != 0:
        raise HarnessError(f"{' '.join(map(str, cmd))} failed ({result.returncode}):\n{result.stderr or result.stdout}")
    return result


def git(*args):
    return run(["git", *args], cwd=REPO).stdout.strip()


def checkout_state(*paths):
    changed = run(["git", "status", "--porcelain", "--untracked-files=no", "--", *paths], cwd=REPO).stdout.splitlines()
    return {"commit": git("rev-parse", "HEAD"), "dirty": bool(changed), "changed_tracked_files": [line[3:] for line in changed]}


def compose(*args, images=None, timeout=900, check=True):
    env = dict(ENV)
    for var in IMAGE_ENV.values():
        env.setdefault(var, "unused")
    env.update(images or {})
    return run(["docker", "compose", "-f", str(COMPOSE), *args], env=env, timeout=timeout, check=check)


def write_bytes(path: Path, data: bytes):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)


def write_json(path: Path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")


# DRF builds Allow from a set, so its order changes with the process's hash seed.
def sorted_allow(value):
    return ", ".join(sorted(m.strip() for m in value.split(","))) if value else value


def http(method, url, body: bytes | None = None, headers=None, timeout=900):
    request = urllib.request.Request(url, data=body, method=method, headers=headers or {})
    try:
        with HTTP.open(request, timeout=timeout) as response:
            return response.status, dict(response.headers.items()), response.read()
    except urllib.error.HTTPError as error:
        return error.code, dict(error.headers.items()), error.read()


def header(headers, name):
    for key, value in headers.items():
        if key.lower() == name.lower():
            return value
    return None




def stack_images():
    out = compose("ps", "--format", "json").stdout.strip()
    rows = [json.loads(line) for line in out.splitlines() if line.strip()] if not out.startswith("[") else json.loads(out)
    return {row["Service"]: row["Image"] for row in rows if row.get("State") == "running"}


def require_stack():
    images = stack_images()
    missing = [s for s in ("r-backend", "r-full-precision", "django-backend", "frontend", "db") if s not in images]
    if missing:
        raise HarnessError(f"Parity stack is not running ({', '.join(missing)} missing); run `parity.py stack up` first.")
    return images


def wait_healthy(service, timeout=180):
    container = f"episelector-parity-{service}-1"
    deadline = time.time() + timeout
    while time.time() < deadline:
        health = run(["docker", "inspect", "--format", "{{.State.Health.Status}}", container], check=False).stdout.strip()
        if health == "healthy":
            return
        time.sleep(2)
    raise HarnessError(f"{container} did not become healthy within {timeout}s")


# The profile shows server-side times; fixed values keep the ui screenshots identical across runs and stack starts.
DEMO_JOINED = "2026-01-05T08:30:00+00:00"
TEMPLATE_CREATED = "2026-01-05T09:15:00+00:00"


def pin_timestamps(timeout=180):
    """Fix the demo user's join date and give every new matching template a fixed creation time.

    The demo user exists once the runtime config advertises it, which also means migrations ran.
    Templates get TEMPLATE_CREATED plus their id in microseconds, so newest-first ordering still holds.
    """
    deadline = time.time() + timeout
    config = {}
    while "demo" not in config:
        if time.time() > deadline:
            raise HarnessError("The parity stack advertised no demo account; cannot pin its timestamps.")
        time.sleep(2)
        try:
            status, _, data = http("GET", f"http://127.0.0.1:{PORTS['frontend']}/api/runtime-config/", timeout=10)
        except OSError:
            continue
        config = json.loads(data) if status == 200 else {}
    username = config["demo"]["username"].replace("'", "''")
    sql = f"""
        UPDATE auth_user SET date_joined = '{DEMO_JOINED}' WHERE username = '{username}';
        CREATE OR REPLACE FUNCTION parity_template_created_at() RETURNS trigger AS $$
        BEGIN NEW.created_at := TIMESTAMPTZ '{TEMPLATE_CREATED}' + NEW.id * INTERVAL '1 microsecond'; RETURN NEW; END
        $$ LANGUAGE plpgsql;
        CREATE OR REPLACE TRIGGER parity_template_created_at BEFORE INSERT ON control_selection_matchingtemplate
            FOR EACH ROW EXECUTE FUNCTION parity_template_created_at();
    """
    run(["docker", "exec", "episelector-parity-db-1", "psql", "-v", "ON_ERROR_STOP=1", "-U", "postgres", "-d", "episelector", "-c", sql])


def cmd_stack(args):
    if args.action == "down":
        compose("down", "--volumes", "--remove-orphans", timeout=300)
        print("parity stack removed (containers and its own volume)")
        return 0
    if args.action == "status":
        print(compose("ps").stdout)
        return 0
    images = {}
    if args.build:
        for service, (name, context, dockerfile) in BUILD.items():
            state = checkout_state(context)
            source = state["commit"][:7] + ("-dirty" if state["dirty"] else "")
            image = f"episelector-parity/{name}:{source}"
            print(f"building {image} ...", flush=True)
            run(["docker", "build", "--label", f"episelector.parity.source={source}", "-t", image,
                 "-f", str(REPO / context / dockerfile), str(REPO / context)], timeout=5400)
            images[IMAGE_ENV[service]] = image
    else:
        tag = args.tag
        for service, (name, _, _) in BUILD.items():
            images[IMAGE_ENV[service]] = f"episelector-parity/{name}:{tag}"
    for flag, var in (("r_image", "PARITY_R_IMAGE"), ("web_image", "PARITY_WEB_IMAGE"), ("frontend_image", "PARITY_FRONTEND_IMAGE")):
        if getattr(args, flag):
            images[var] = getattr(args, flag)
    compose("down", "--volumes", "--remove-orphans", timeout=300)
    compose("up", "-d", "--wait", "--wait-timeout", "240", images=images, timeout=400)
    pin_timestamps()
    for line in sorted(f"{s}: {i}" for s, i in stack_images().items()):
        print(line)
    return 0




def capture_versions(out: Path, images):
    versions = {"checkout": checkout_state(), "captured_at": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"), "images": {}}
    for service, image in sorted(images.items()):
        info = json.loads(run(["docker", "image", "inspect", image]).stdout)[0]
        versions["images"][service] = {"image": image, "id": info["Id"], "repo_digests": info.get("RepoDigests", []),
                                      "created": info.get("Created"), "labels": (info.get("Config") or {}).get("Labels") or {}}
    project = "episelector-parity"
    r_script = (
        'print(sessionInfo()); cat("\\n"); print(extSoftVersion()); cat("\\nLa_library:", La_library(), "\\nLa_version:", La_version(), "\\n");'
        'ip <- installed.packages(); write.csv(ip[order(ip[, "Package"]), c("Package", "Version", "LibPath", "Built")], "/tmp/pkgs.csv", row.names = FALSE)'
    )
    versions_dir = out / "versions"
    versions_dir.mkdir(parents=True, exist_ok=True)
    (versions_dir / "r-sessionInfo.txt").write_text(run(["docker", "exec", f"{project}-r-backend-1", "Rscript", "-e", r_script]).stdout)
    (versions_dir / "r-packages.csv").write_text(run(["docker", "exec", f"{project}-r-backend-1", "cat", "/tmp/pkgs.csv"]).stdout)
    web = f"{project}-django-backend-1"
    (versions_dir / "python.txt").write_text(
        run(["docker", "exec", web, "python", "--version"]).stdout + run(["docker", "exec", web, "pip", "freeze", "--all"]).stdout
    )
    nginx = run(["docker", "exec", f"{project}-frontend-1", "nginx", "-v"])
    (versions_dir / "frontend-image.txt").write_text((nginx.stdout + nginx.stderr).strip() + "\n")
    pg = run(["docker", "exec", f"{project}-db-1", "psql", "-U", "postgres", "-tAc", "select version()"])
    (versions_dir / "postgres.txt").write_text(pg.stdout)
    frontend = REPO / "frontend"
    npm_ls = run(["npm", "ls", "--depth=0", "--json"], cwd=frontend, check=False)
    (versions_dir / "npm-ls.json").write_text(npm_ls.stdout)
    tools = {
        "node": run(["node", "--version"]).stdout.strip(),
        "npm": run(["npm", "--version"], cwd=frontend).stdout.strip(),
        "pdftotext": (run(["pdftotext", "-v"], check=False).stderr.splitlines() or [""])[0],
        "imagemagick": run(["magick", "-version"]).stdout.splitlines()[0],
        "npm_ls_exit_status": npm_ls.returncode,
    }
    versions["host_tools"] = tools
    write_json(versions_dir / "versions.json", versions)




def r_cases():
    return json.loads((FIXTURES / "r-cases.json").read_text())


def r_request(port, case):
    body = (FIXTURES / "bodies" / f"{case['body']}.json").read_bytes()
    query = urllib.parse.urlencode(case["params"])
    url = f"http://127.0.0.1:{port}/{case['endpoint']}" + (f"?{query}" if query else "")
    status, headers, data = http(case.get("method", "POST"), url, body, {"Content-Type": "application/json"})
    return {"status": status, "content_type": header(headers, "Content-Type")}, data


def capture_r(out: Path):
    findings = []
    cases = r_cases()
    for server, port in (("api", PORTS["r"]), ("full", PORTS["r_full"])):
        started = time.time()
        for case in cases:
            first_meta, first = r_request(port, case)
            second_meta, second = r_request(port, case)
            if (first_meta, first) != (second_meta, second):
                findings.append({"server": server, "case": case["id"], "finding": "two identical requests returned different responses",
                                 "first_sha256": hashlib.sha256(first).hexdigest(), "second_sha256": hashlib.sha256(second).hexdigest()})
                write_bytes(out / "r" / server / f"{case['id']}.second.body", second)
            write_bytes(out / "r" / server / f"{case['id']}.body", first)
            write_json(out / "r" / server / f"{case['id']}.meta.json", {**first_meta, "request": case, "sha256": hashlib.sha256(first).hexdigest()})
        print(f"r/{server}: {len(cases)} cases x2 in {time.time() - started:.0f}s", flush=True)
    write_json(out / "r" / "findings.json", findings)
    for finding in findings:
        print(f"FINDING r/{finding['server']} {finding['case']}: {finding['finding']}")




class DjangoNormalizer:
    """Replaces values that legitimately change between runs (tokens, timestamps, ids, generated names)."""

    def __init__(self, username, password):
        self.username, self.password = username, password
        self.ids = {"user": {}, "template": {}}

    def placeholder(self, kind, value):
        table = self.ids[kind]
        table.setdefault(value, f"<{kind}:{len(table) + 1}>")
        return table[value]

    def text(self, text: str) -> str:
        text = text.replace(self.username, "<parity-user>").replace(self.password, "<parity-password>")
        text = re.sub(r'"token":"[0-9a-f]{40}"', '"token":"<token>"', text)
        text = re.sub(r'"(created_at)":"[0-9T:.+\-Z ]+"', r'"\1":"<timestamp>"', text)
        text = re.sub(r'("demo":\{"username":"[^"]*","password":)"[^"]*"', r'\1"<redacted>"', text)
        text = re.sub(r'"user":\{"id":(\d+)', lambda m: '"user":{"id":"' + self.placeholder("user", m.group(1)) + '"', text)
        text = re.sub(r'"id":(\d+)', lambda m: '"id":"' + self.placeholder("template", m.group(1)) + '"', text)
        return text

    def path(self, path: str) -> str:
        return re.sub(r"/matching-templates/(\d+)/", lambda m: f"/matching-templates/{self.placeholder('template', m.group(1))}/", path)


def capture_django(out: Path):
    base = f"http://127.0.0.1:{PORTS['frontend']}"
    username = f"parity-{secrets.token_hex(6)}"
    password = secrets.token_urlsafe(18)
    norm = DjangoNormalizer(username, password)
    state = {}
    e2e60 = json.loads((FIXTURES / "bodies" / "e2e60.json").read_text())
    ps_query = {"group_indicator": "group", "matching_method": "propensity_score", "algorithm": "nearest",
                "covariates": '["age","bmi"]', "replace": "false", "ratio": "1"}
    vm_query = {"group_indicator": "group", "matching_method": "variable_matching", "matching_variables": '["age","bmi"]',
                "matching_tolerances": '{"bmi":0.3}', "replace": "false", "ratio": "1"}
    template = {"group_indicator": "group", "covariates": ["age", "bmi"], "matching_variables": None,
                "matching_method": "propensity_score", "score_method": "logistic_regression", "algorithm": "nearest",
                "replace": False, "ratio": 1, "caliper": 1, "matching_tolerances": None, "result_dataset_json": '[{"group":0}]'}

    def auth():
        return {"Authorization": f"Token {state['token']}"}

    def q(path, params):
        return f"{path}?{urllib.parse.urlencode(params)}"

    steps = [
        ("runtime-config", "GET", "/api/runtime-config/", None, {}),
        ("login-invalid-credentials", "POST", "/api/login/", {"username": "nobody", "password": "wrong"}, {}),
        ("login-malformed-json", "POST", "/api/login/", b"{not json", {}),
        ("register-missing-fields", "POST", "/api/register/", {}, {}),
        ("register", "POST", "/api/register/", {"username": username, "password": password}, {}),
        ("register-duplicate", "POST", "/api/register/", {"username": username, "password": password}, {}),
        ("login", "POST", "/api/login/", {"username": username, "password": password}, {}),
        ("language-get-anonymous", "GET", "/api/language-preference/", None, {}),
        ("language-get-invalid-token", "GET", "/api/language-preference/", None, {"Authorization": "Token " + "0" * 40}),
        ("language-get-unset", "GET", "/api/language-preference/", None, auth),
        ("language-put-unsupported", "PUT", "/api/language-preference/", {"language": "fr"}, auth),
        ("language-put-en", "PUT", "/api/language-preference/", {"language": "en"}, auth),
        ("language-get-en", "GET", "/api/language-preference/", None, auth),
        ("template-create", "POST", "/control_selection/matching-templates/", template, auth),
        ("template-create-legacy-keys", "POST", "/control_selection/matching-templates/", {"groupindicator": "group", "mratio": 1}, auth),
        ("template-create-invalid-types", "POST", "/control_selection/matching-templates/",
         {**template, "ratio": "1", "replace": "no", "matching_method": "genetic", "covariates": "age"}, auth),
        ("template-list", "GET", "/control_selection/matching-templates/", None, auth),
        ("template-get", "GET", lambda: f"/control_selection/matching-templates/{state['template_id']}/", None, auth),
        ("template-delete", "DELETE", lambda: f"/control_selection/matching-templates/{state['template_id']}/", None, auth),
        ("template-get-deleted", "GET", lambda: f"/control_selection/matching-templates/{state['template_id']}/", None, auth),
        ("template-delete-deleted", "DELETE", lambda: f"/control_selection/matching-templates/{state['template_id']}/", None, auth),
        ("summary-ps", "POST", q("/control_selection/summary", ps_query), e2e60, {}),
        ("result-data-vm", "POST", q("/control_selection/result_data", vm_query), e2e60, {}),
        ("summary-legacy-keys", "POST", q("/control_selection/summary", {**ps_query, "mratio": "1", "groupindicator": "group"}), e2e60, {}),
        ("r-400-invalid-method", "POST", q("/control_selection/result_data", {**ps_query, "matching_method": "genetic"}), e2e60, {}),
        ("r-422-unsatisfiable", "POST", q("/control_selection/result_data", {**vm_query, "matching_tolerances": '{"age":0.0001}'}), e2e60, {}),
        ("r-500-unexpected", "POST", q("/control_selection/result_data", {k: v for k, v in ps_query.items() if k != "ratio"}), e2e60, {}),
        ("r-405-numeric-columns", "POST", "/control_selection/numeric_columns", e2e60, {}),
        ("summary-method-not-allowed", "GET", "/control_selection/summary", None, {}),
        ("logout", "POST", "/api/logout/", None, auth),
        ("logout-again", "POST", "/api/logout/", None, auth),
        ("r-unavailable", "POST", q("/control_selection/summary", ps_query), e2e60, {}),
    ]

    for index, (name, method, path, payload, headers) in enumerate(steps, start=1):
        path = path() if callable(path) else path
        headers = headers() if callable(headers) else dict(headers)
        body = None
        if payload is not None:
            body = payload if isinstance(payload, bytes) else json.dumps(payload).encode()
            headers["Content-Type"] = "application/json"
        if name == "r-unavailable":
            compose("stop", "r-backend", timeout=120)
        try:
            status, response_headers, data = http(method, base + path, body, headers)
        finally:
            if name == "r-unavailable":
                compose("start", "r-backend", timeout=120)
        text = data.decode("utf-8", errors="replace")
        if name in ("register", "login"):
            state["token"] = json.loads(text)["token"]
        if name == "template-create":
            state["template_id"] = json.loads(text)["id"]
        record = {
            "request": {"method": method, "path": norm.path(path),
                        "headers": sorted(k for k in headers if k != "Content-Type"),
                        "body": norm.text(body.decode()) if body and len(body) < 4000 else (f"<{len(body)} bytes>" if body else None)},
            "status": status,
            "content_type": header(response_headers, "Content-Type"),
            "www_authenticate": header(response_headers, "WWW-Authenticate"),
            "allow": sorted_allow(header(response_headers, "Allow")),
        }
        stem = out / "django" / f"{index:02d}-{name}"
        write_json(stem.with_suffix(".meta.json"), record)
        write_bytes(stem.with_suffix(".body"), norm.text(text).encode())
    wait_healthy("r-backend")
    print(f"django: {len(steps)} requests", flush=True)




def capture_frontend(out: Path, surfaces, inputs: Path):
    script = HERE / "lib" / "frontend-capture.mjs"
    run(["node", str(script), "--out", str(out), "--inputs", str(inputs), "--only", ",".join(surfaces)], timeout=900, capture=False)
    print(f"frontend: {', '.join(surfaces)}", flush=True)




def capture(out: Path, surfaces, inputs: Path):
    images = require_stack()
    out.mkdir(parents=True, exist_ok=True)
    capture_versions(out, images)
    if "r" in surfaces:
        capture_r(out)
    if "django" in surfaces:
        capture_django(out)
    frontend = [s for s in FRONTEND_SURFACES if s in surfaces]
    if frontend:
        if not (inputs / "r" / "api").is_dir():
            raise HarnessError(f"Frontend capture reads R responses from {inputs}/r/api; capture r first.")
        capture_frontend(out, frontend, inputs)


DATA_SURFACES = ["r", "django", *FRONTEND_SURFACES]
VERSION_FILES = {
    "r": ["r-sessionInfo.txt", "r-packages.csv"],
    "django": ["python.txt", "postgres.txt"],
    **{surface: ["npm-ls.json", "frontend-image.txt"] for surface in FRONTEND_SURFACES},
}


def surface_path(root: Path, surface):
    return root / "frontend" / surface if surface in FRONTEND_SURFACES else root / surface


def record_surfaces(versions_dir: Path, surfaces, seed=None):
    path = versions_dir / "surfaces.json"
    current = json.loads((versions_dir / "versions.json").read_text())
    entry = {key: current[key] for key in ("checkout", "captured_at", "images", "host_tools")}
    if path.exists():
        record = json.loads(path.read_text())
    else:
        base = seed or entry
        record = {surface: base for surface in DATA_SURFACES}
    record.update({surface: entry for surface in surfaces})
    write_json(path, record)


def cmd_freeze(args):
    surfaces = [s for s in expand(args.surfaces or ["all"]) if s != "ui"]
    if "ui" in (args.surfaces or []):
        raise HarnessError("The ui reference is an e2e run; use `parity.py ui run --reference NAME` instead.")
    full = set(surfaces) == set(DATA_SURFACES)
    if full and REFERENCES.exists() and not args.force:
        raise HarnessError(f"{REFERENCES} exists; pass --force to replace all frozen references, or name the surfaces to re-freeze.")
    if not full and not REFERENCES.is_dir():
        raise HarnessError(f"{REFERENCES} does not exist yet; run a full `parity.py freeze` first.")
    staging = Path(tempfile.mkdtemp(prefix="parity-freeze-", dir=HERE))
    try:
        capture(staging, surfaces, inputs=staging if "r" in surfaces else REFERENCES)
        if full:
            record_surfaces(staging / "versions", surfaces)
            if REFERENCES.exists():
                shutil.rmtree(REFERENCES)
            staging.rename(REFERENCES)
        else:
            old_versions = REFERENCES / "versions"
            seed = None
            if not (old_versions / "surfaces.json").exists():
                previous = json.loads((old_versions / "versions.json").read_text())
                seed = {key: previous.get(key) for key in ("checkout", "captured_at", "images", "host_tools")}
            for surface in surfaces:
                target = surface_path(REFERENCES, surface)
                if target.exists():
                    shutil.rmtree(target)
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.move(str(surface_path(staging, surface)), str(target))
                for name in VERSION_FILES[surface]:
                    shutil.copy2(staging / "versions" / name, old_versions / name)
            shutil.copy2(staging / "versions" / "versions.json", old_versions / "versions.json")
            record_surfaces(old_versions, surfaces, seed)
    finally:
        if staging.exists():
            shutil.rmtree(staging)
    print(f"references frozen in {REFERENCES}: {', '.join(surfaces)}")
    return 0




class Obj(list):
    pass


def load_json(data: bytes):
    return json.loads(data, parse_float=Decimal, parse_int=Decimal, object_pairs_hook=Obj)


def last_digit_unit(a: Decimal, b: Decimal) -> Decimal:
    decimals = max(-a.as_tuple().exponent, -b.as_tuple().exponent, 0)
    return Decimal(1).scaleb(-decimals)


class Walk:
    """Modes: 'full' allows RTOL/ATOL, 'printed' notes last-printed-digit flips, 'exact' allows nothing."""

    def __init__(self, mode):
        self.mode = mode
        self.diffs: list[str] = []
        self.notes: list[str] = []
        self.max_abs = Decimal(0)
        self.max_rel = Decimal(0)

    def diff(self, path, message):
        if len(self.diffs) < 50:
            self.diffs.append(f"{path or '$'}: {message}")
        elif len(self.diffs) == 50:
            self.diffs.append("... more differences omitted")

    def __call__(self, a, b, path="", key=None):
        if isinstance(a, Obj) and isinstance(b, Obj):
            keys_a, keys_b = [k for k, _ in a], [k for k, _ in b]
            if keys_a != keys_b:
                self.diff(path, f"keys differ: reference {keys_a} vs run {keys_b}")
            values_b = dict(b)
            for k, value in a:
                if k in values_b:
                    self(value, values_b[k], f"{path}.{k}" if k.isidentifier() else f'{path}["{k}"]', k)
        elif isinstance(a, list) and isinstance(b, list) and not isinstance(a, Obj) and not isinstance(b, Obj):
            if len(a) != len(b):
                self.diff(path, f"length {len(a)} vs {len(b)}")
            for i, (x, y) in enumerate(zip(a, b)):
                self(x, y, f"{path}[{i}]", key)
        elif isinstance(a, Decimal) and isinstance(b, Decimal):
            self.number(a, b, path, key)
        elif type(a) is not type(b) or a != b:
            self.diff(path, f"{json_repr(a)} vs {json_repr(b)}")

    def number(self, a, b, path, key):
        if str(a) == str(b):
            return
        if key in EXACT_KEYS:
            self.diff(path, f"{a} vs {b} (must be identical)")
            return
        if key == WEIGHT_KEY and (a > 0) != (b > 0):
            self.diff(path, f"{a} vs {b} (matched/unmatched changed)")
            return
        delta = abs(a - b)
        if self.mode == "full":
            scale = max(abs(a), abs(b))
            self.max_abs = max(self.max_abs, delta)
            if scale:
                self.max_rel = max(self.max_rel, delta / scale)
            if delta > ATOL + RTOL * scale:
                self.diff(path, f"{a} vs {b} (|diff| {delta:.3e} exceeds floating-point tolerance)")
        elif self.mode == "printed" and delta <= last_digit_unit(a, b):
            self.notes.append(f"{path}: {a} vs {b} (last printed digit)")
        else:
            self.diff(path, f"{a} vs {b}")


def json_repr(value):
    if isinstance(value, Obj):
        return "{" + ", ".join(f"{k}: …" for k, _ in value[:5]) + (", …}" if len(value) > 5 else "}")
    if isinstance(value, list):
        return f"[{len(value)} items]"
    return json.dumps(value, default=str, ensure_ascii=False)


class Report:
    def __init__(self, surface, ref: Path, run_dir: Path, out: Path):
        self.surface, self.ref, self.run_dir, self.out = surface, ref, run_dir, out
        self.items = []
        self.info = []

    def add(self, name, status, details=(), images=(), text_diff=None):
        self.items.append({"name": name, "status": status, "details": list(details), "images": list(images), "text_diff": text_diff})

    @property
    def failed(self):
        return any(item["status"] in ("DIFF", "MISSING", "EXTRA") for item in self.items)

    def counts(self):
        counts = {}
        for item in self.items:
            counts[item["status"]] = counts.get(item["status"], 0) + 1
        return counts

    def write(self):
        self.out.mkdir(parents=True, exist_ok=True)
        page = self.out / f"{self.surface}.html"
        rel = lambda p: os.path.relpath(p, self.out)
        rows = []
        order = {"DIFF": 0, "MISSING": 1, "EXTRA": 2, "NOTE": 3, "same": 4}
        for item in sorted(self.items, key=lambda i: (order.get(i["status"], 9), i["name"])):
            parts = [f'<section class="{html.escape(item["status"])}"><h3>{html.escape(item["status"])} &middot; {html.escape(item["name"])}</h3>']
            if item["details"]:
                parts.append("<ul>" + "".join(f"<li><code>{html.escape(d)}</code></li>" for d in item["details"]) + "</ul>")
            if item["text_diff"]:
                parts.append(f"<pre>{html.escape(item['text_diff'])}</pre>")
            if item["images"]:
                parts.append('<div class="images">' + "".join(
                    f'<figure><a href="{html.escape(rel(p))}"><img src="{html.escape(rel(p))}" alt=""></a><figcaption>{html.escape(label)}</figcaption></figure>'
                    for label, p in item["images"] if p and Path(p).exists()) + "</div>")
            parts.append("</section>")
            if item["status"] != "same":
                rows.append("".join(parts))
        same = sum(1 for i in self.items if i["status"] == "same")
        verdict = "FAIL" if self.failed else "PASS"
        page.write_text(f"""<!doctype html><meta charset="utf-8"><title>{self.surface} parity: {verdict}</title>
<style>body{{font:14px system-ui,sans-serif;margin:24px}}section{{border-left:4px solid #999;padding:4px 12px;margin:12px 0}}
.DIFF,.MISSING,.EXTRA{{border-color:#b11b18}}.NOTE{{border-color:#d9a400}}pre{{background:#f6f6f6;padding:8px;overflow:auto;max-height:480px}}
.images{{display:flex;gap:12px;flex-wrap:wrap;align-items:flex-start}}figure{{margin:0}}img{{max-width:560px;border:1px solid #ccc}}</style>
<h1>{html.escape(self.surface)} parity: {verdict}</h1>
<p>Reference: <code>{html.escape(str(self.ref))}</code><br>Run: <code>{html.escape(str(self.run_dir))}</code><br>
{html.escape(json.dumps(self.counts()))} &middot; {same} identical items not listed.</p>
{''.join(f'<p>{html.escape(line)}</p>' for line in self.info)}
{''.join(rows)}""", encoding="utf-8")
        return page


def files(root: Path, pattern):
    return {p.relative_to(root).as_posix(): p for p in sorted(root.glob(pattern))} if root.exists() else {}


def presence(report, ref_files, run_files):
    for name in sorted(set(ref_files) - set(run_files)):
        report.add(name, "MISSING", ["present in the reference, absent in the run"])
    for name in sorted(set(run_files) - set(ref_files)):
        report.add(name, "EXTRA", ["absent in the reference, present in the run"])
    return sorted(set(ref_files) & set(run_files))


def text_diff(a: Path, b: Path):
    left = a.read_text(encoding="utf-8", errors="replace").splitlines(keepends=True)
    right = b.read_text(encoding="utf-8", errors="replace").splitlines(keepends=True)
    return "".join(difflib.unified_diff(left, right, "reference", "run", n=2))[:20000]


def image_diff(a: Path, b: Path, diff_png: Path):
    """Returns (differing pixel count or None if sizes differ, size message)."""
    size = lambda p: run(["magick", "identify", "-format", "%wx%h", str(p)]).stdout.strip()
    sa, sb = size(a), size(b)
    if sa != sb:
        return None, f"size {sa} vs {sb}"
    diff_png.parent.mkdir(parents=True, exist_ok=True)
    result = run(["magick", "compare", "-metric", "AE", str(a), str(b), str(diff_png)], check=False)
    if result.returncode > 1:
        raise HarnessError(result.stderr)
    return int(float(result.stderr.split()[0])), sa


def compare_exact_files(report, ref_dir, run_dir, pattern, show_diff=True):
    for name in presence(report, files(ref_dir, pattern), files(run_dir, pattern)):
        a, b = ref_dir / name, run_dir / name
        if a.read_bytes() == b.read_bytes():
            report.add(name, "same")
        else:
            report.add(name, "DIFF", ["bytes differ"], text_diff=text_diff(a, b) if show_diff else None)


def compare_images(report, ref_dir, run_dir, pattern, diff_dir):
    for name in presence(report, files(ref_dir, pattern), files(run_dir, pattern)):
        a, b = ref_dir / name, run_dir / name
        if a.read_bytes() == b.read_bytes():
            report.add(name, "same")
            continue
        diff_png = diff_dir / name
        pixels, info = image_diff(a, b, diff_png)
        if pixels == 0:
            report.add(name, "same", [f"PNG bytes differ, pixels identical ({info})"])
            continue
        detail = f"{pixels} pixels differ ({info})" if pixels is not None else info
        report.add(name, "DIFF", [detail], images=[("reference", a), ("run", b), ("difference", diff_png if pixels else None)])




def compare_r(report: Report):
    ref, cur = report.ref / "r", report.run_dir / "r"
    # A last-digit flip in the 4-decimal API response is only legitimate if full precision differs within tolerance.
    full_within_tolerance = {}
    totals = {"full": Walk("full")}
    for server in ("full", "api"):
        metas = presence(report, files(ref / server, "*.meta.json"), files(cur / server, "*.meta.json"))
        for name in metas:
            case = name.removesuffix(".meta.json")
            label = f"{server}/{case}"
            meta_a, meta_b = json.loads((ref / server / name).read_text()), json.loads((cur / server / name).read_text())
            body_a, body_b = (ref / server / f"{case}.body").read_bytes(), (cur / server / f"{case}.body").read_bytes()
            problems = [f"{field}: {meta_a.get(field)} vs {meta_b.get(field)}" for field in ("status", "content_type", "request") if meta_a.get(field) != meta_b.get(field)]
            if body_a == body_b and not problems:
                report.add(label, "same")
                continue
            try:
                walk = Walk("full" if server == "full" else "printed")
                walk(load_json(body_a), load_json(body_b))
            except json.JSONDecodeError:
                walk = Walk("exact")
                walk.diff("", "non-JSON bodies differ")
            if server == "full":
                totals["full"].max_abs = max(totals["full"].max_abs, walk.max_abs)
                totals["full"].max_rel = max(totals["full"].max_rel, walk.max_rel)
                full_within_tolerance[case] = not walk.diffs and not problems
            elif walk.notes and not full_within_tolerance.get(case):
                problems.append("last-digit differences in the API response, but the full-precision response is identical or differs beyond tolerance")
            details = problems + walk.diffs
            if details:
                report.add(label, "DIFF", details + walk.notes[:10])
            elif server == "full":
                report.add(label, "NOTE", [f"numbers within floating-point tolerance (max |diff| {walk.max_abs:.3e}, max rel {walk.max_rel:.3e})"])
            else:
                report.add(label, "NOTE", walk.notes[:20] + (["..."] if len(walk.notes) > 20 else []))
    findings = json.loads((cur / "findings.json").read_text()) if (cur / "findings.json").exists() else []
    for finding in findings:
        report.add(f"repeatability/{finding['server']}/{finding['case']}", "DIFF", [finding["finding"]])
    report.info.append(f"Full-precision tolerance: |diff| <= {ATOL} + {RTOL} * max(|a|, |b|). "
                       f"Largest observed: abs {totals['full'].max_abs:.3e}, rel {totals['full'].max_rel:.3e}. "
                       f"MatchingID, matched/unmatched weights and case counts must be identical.")


def compare_django(report: Report):
    ref, cur = report.ref / "django", report.run_dir / "django"
    for name in presence(report, files(ref, "*.meta.json"), files(cur, "*.meta.json")):
        stem = name.removesuffix(".meta.json")
        meta_a, meta_b = json.loads((ref / name).read_text()), json.loads((cur / name).read_text())
        body_a, body_b = (ref / f"{stem}.body").read_bytes(), (cur / f"{stem}.body").read_bytes()
        problems = [f"{k}: {meta_a.get(k)!r} vs {meta_b.get(k)!r}" for k in meta_a.keys() | meta_b.keys() if meta_a.get(k) != meta_b.get(k)]
        if body_a == body_b and not problems:
            report.add(stem, "same")
            continue
        notes = []
        try:
            walk = Walk("printed")
            walk(load_json(body_a), load_json(body_b))
            problems += walk.diffs
            notes = walk.notes
        except json.JSONDecodeError:
            problems.append("non-JSON bodies differ")
        report.add(stem, "DIFF" if problems else "NOTE", problems + notes[:20],
                   text_diff=None if not problems else "\n".join(difflib.unified_diff(
                       [body_a.decode(errors="replace")[:6000]], [body_b.decode(errors="replace")[:6000]], "reference", "run", lineterm="")))


def compare_charts(report: Report):
    ref, cur = report.ref / "frontend" / "charts", report.run_dir / "frontend" / "charts"
    compare_exact_files(report, ref, cur, "*.options.json")
    compare_exact_files(report, ref, cur, "*.svg")
    compare_images(report, ref, cur, "*.png", report.out / "charts-diff")
    info = lambda d: (d / "browser.json").read_text().strip() if (d / "browser.json").exists() else "?"
    report.info.append(f"Rendered with reference browser {info(ref)}, run browser {info(cur)}.")


def compare_pdf(report: Report):
    ref, cur = report.ref / "frontend" / "pdf", report.run_dir / "frontend" / "pdf"
    compare_exact_files(report, ref, cur, "*.txt")
    compare_exact_files(report, ref, cur, "*.pages.json")
    compare_images(report, ref, cur, "*-page-*.png", report.out / "pdf-diff")
    changed = [n for n in presence(Report("x", ref, cur, report.out), files(ref, "*.pdf"), files(cur, "*.pdf"))
               if (ref / n).read_bytes() != (cur / n).read_bytes()]
    if changed:
        report.info.append(f"PDF bytes differ for {len(changed)} file(s) (informational; text, page count and rasters decide).")


def compare_dir(subdir, pattern):
    def compare(report: Report):
        compare_exact_files(report, report.ref / "frontend" / subdir, report.run_dir / "frontend" / subdir, pattern)
    return compare


COMPARE = {
    "r": compare_r,
    "django": compare_django,
    "charts": compare_charts,
    "pdf": compare_pdf,
    "markdown": compare_dir("markdown", "*.md"),
    "csv": compare_dir("csv", "*.csv"),
    "papaparse": compare_dir("papaparse", "*.json"),
}


def compare(surface, ref: Path, run_dir: Path, report_dir: Path):
    report = Report(surface, ref, run_dir, report_dir)
    COMPARE[surface](report)
    if not report.items:
        raise HarnessError(f"Nothing to compare for {surface} in {ref} and {run_dir}.")
    page = report.write()
    verdict = "FAIL" if report.failed else "PASS"
    print(f"{surface}: {verdict} {json.dumps(report.counts())} -> {page}")
    return 1 if report.failed else 0


def new_run_dir(label):
    stamp = dt.datetime.now().strftime("%Y%m%d-%H%M%S")
    path = RUNS / f"{stamp}-{label}"
    path.mkdir(parents=True, exist_ok=False)
    return path


def expand(surfaces):
    chosen = SURFACES if "all" in surfaces else surfaces
    unknown = set(chosen) - set(SURFACES)
    if unknown:
        raise HarnessError(f"Unknown surface(s): {', '.join(sorted(unknown))}; choose from {', '.join(SURFACES)} or all.")
    return [s for s in SURFACES if s in chosen]


def cmd_capture(args):
    out = Path(args.out).resolve() if args.out else new_run_dir("capture")
    capture(out, [s for s in expand(args.surfaces) if s != "ui"], Path(args.inputs).resolve() if args.inputs else REFERENCES)
    print(f"captured into {out}")
    return 0


def cmd_compare(args):
    ref = Path(args.ref).resolve()
    run_dir = Path(args.run).resolve()
    status = 0
    for surface in expand(args.surfaces):
        if surface == "ui":
            status |= compare_ui(args.ui_run, run_dir / "reports")
        else:
            status |= compare(surface, ref, run_dir, run_dir / "reports")
    return status


def cmd_check(args):
    surfaces = expand(args.surfaces)
    run_dir = new_run_dir("-".join(surfaces) if len(surfaces) < 4 else "all")
    data_surfaces = [s for s in surfaces if s != "ui"]
    if data_surfaces:
        capture(run_dir, data_surfaces, REFERENCES)
    status = 0
    for surface in data_surfaces:
        status |= compare(surface, REFERENCES, run_dir, run_dir / "reports")
    if "ui" in surfaces:
        run_id = ui_run(reference=None)
        status |= compare_ui(run_id, run_dir / "reports")
    print(f"{'FAIL' if status else 'PASS'}: reports in {run_dir / 'reports'}")
    return status




def e2e_runs():
    runs = []
    for run_json in sorted(E2E_RUNS.glob("*/run.json")):
        runs.append(json.loads(run_json.read_text()))
    return runs


def ui_run(reference):
    require_stack()
    base = f"http://127.0.0.1:{PORTS['frontend']}"
    status, _, data = http("GET", f"{base}/api/runtime-config/")
    config = json.loads(data) if status == 200 else {}
    if "demo" not in config:
        raise HarnessError("The parity stack advertises no demo credentials; cannot run the e2e walkthrough.")
    env = {**ENV, "E2E_BASE_URL": base, "E2E_USERNAME": config["demo"]["username"], "E2E_PASSWORD": config["demo"]["password"]}
    before = {r["id"] for r in e2e_runs()}
    result = subprocess.run(["npm", "run", "test:e2e"], cwd=REPO / "frontend", env=env, timeout=1800)
    created = [r for r in e2e_runs() if r["id"] not in before]
    if not created:
        raise HarnessError("The e2e run archived no screenshots.")
    run_id = created[-1]["id"]
    if result.returncode != 0:
        raise HarnessError(f"e2e walkthrough failed (exit {result.returncode}); archived as run {run_id}.")
    if reference:
        mark_reference(run_id, reference)
    return run_id


def mark_reference(run_id, name):
    for other in e2e_runs():
        if other.get("reference") == name and other["id"] != run_id:
            other.pop("reference")
            write_json(E2E_RUNS / other["id"] / "run.json", other)
    path = E2E_RUNS / run_id / "run.json"
    data = json.loads(path.read_text())
    data["reference"] = name
    path.write_text(json.dumps(data, indent=1))
    print(f"e2e run {run_id} is now the '{name}' reference")


def compare_ui(run_id, report_dir: Path, name=UI_REFERENCE_NAME):
    runs = e2e_runs()
    reference = next((r for r in runs if r.get("reference") == name), None)
    if reference is None:
        raise HarnessError(f"No archived e2e run is marked as reference '{name}'.")
    current = next((r for r in runs if r["id"] == run_id), None) if run_id else next((r for r in reversed(runs) if r["id"] != reference["id"]), None)
    if current is None:
        raise HarnessError("No e2e run to compare with the reference.")
    ref_dir, cur_dir = E2E_RUNS / reference["id"], E2E_RUNS / current["id"]
    report = Report("ui", ref_dir, cur_dir, report_dir)
    report.info.append(f"Reference run {reference['id']} (commit {reference.get('commit')}), run {current['id']} (commit {current.get('commit')}).")
    compare_images(report, ref_dir, cur_dir, "*/stages/*.png", report_dir / "ui-diff")
    page = report.write()
    print(f"ui: {'FAIL' if report.failed else 'PASS'} {json.dumps(report.counts())} -> {page}")
    return 1 if report.failed else 0


def cmd_ui(args):
    if args.action == "run":
        run_id = ui_run(args.reference)
        print(f"e2e run archived as {run_id}")
        return 0
    if args.action == "mark-reference":
        mark_reference(args.run_id, args.reference or UI_REFERENCE_NAME)
        return 0
    return compare_ui(args.run_id, (Path(args.report).resolve() if args.report else new_run_dir("ui") / "reports"))




def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)

    stack = sub.add_parser("stack", help="start/stop the throwaway parity stack")
    stack.add_argument("action", choices=["up", "down", "status"])
    stack.add_argument("--build", action="store_true", help="build images from the current checkout (tag <commit>[-dirty])")
    stack.add_argument("--tag", default=None, help="use episelector-parity/<svc>:TAG images")
    for flag in ("r", "web", "frontend"):
        stack.add_argument(f"--{flag}-image", help=f"explicit {flag} image (overrides --tag)")
    stack.set_defaults(func=cmd_stack)

    freeze = sub.add_parser("freeze", help="capture data surfaces into references/ (all when none are named)")
    freeze.add_argument("surfaces", nargs="*", help=f"{', '.join(DATA_SURFACES)} or all (default)")
    freeze.add_argument("--force", action="store_true", help="required to replace all references at once")
    freeze.set_defaults(func=cmd_freeze)

    cap = sub.add_parser("capture", help="capture surfaces into a directory without comparing")
    cap.add_argument("surfaces", nargs="+")
    cap.add_argument("--out")
    cap.add_argument("--inputs", help="directory whose r/api responses feed the frontend capture (default: references)")
    cap.set_defaults(func=cmd_capture)

    cmp_ = sub.add_parser("compare", help="compare two capture directories")
    cmp_.add_argument("surfaces", nargs="+")
    cmp_.add_argument("--ref", default=str(REFERENCES))
    cmp_.add_argument("--run", required=True)
    cmp_.add_argument("--ui-run", help="e2e run id for the ui surface (default: latest)")
    cmp_.set_defaults(func=cmd_compare)

    check = sub.add_parser("check", help="capture the given surfaces from the running stack and compare with references/")
    check.add_argument("surfaces", nargs="+", help=f"{', '.join(SURFACES)} or all")
    check.set_defaults(func=cmd_check)

    ui = sub.add_parser("ui", help="e2e walkthrough runs and their reference")
    ui.add_argument("action", choices=["run", "mark-reference", "compare"])
    ui.add_argument("run_id", nargs="?")
    ui.add_argument("--reference", help=f"name to mark the run with (default for mark-reference: {UI_REFERENCE_NAME})")
    ui.add_argument("--report")
    ui.set_defaults(func=cmd_ui)

    args = parser.parse_args(argv)
    if args.command == "stack" and args.action == "up" and not (args.build or args.tag):
        parser.error("stack up needs --build or --tag")
    try:
        return args.func(args)
    except HarnessError as error:
        print(f"error: {error}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
