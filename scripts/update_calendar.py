"""Gera um calendário estático sem informações sobre repositórios ou autores."""

import argparse
import base64
import json
import re
import subprocess
import sys
from datetime import date, datetime, timedelta
from html.parser import HTMLParser
from pathlib import Path

TARGET = Path(__file__).resolve().parents[1] / "assets" / "activity.json"
GH = "gh"
ENDPOINT = "repos/meuNobre/portfolio-nobre/contents/assets/activity.json"
LEVELS = ("NONE", "FIRST_QUARTILE", "SECOND_QUARTILE", "THIRD_QUARTILE", "FOURTH_QUARTILE")


class Calendar(HTMLParser):
    def __init__(self):
        super().__init__()
        self.cells = {}
        self.counts = {}
        self.total = None
        self.label = None

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        if tag == "td" and "data-date" in attributes:
            self.cells[attributes["id"]] = (
                attributes["data-date"], int(attributes["data-level"])
            )
        elif tag == "tool-tip":
            self.label = attributes.get("for")
        elif attributes.get("id") == "js-contribution-activity-description":
            self.label = "total"

    def handle_data(self, text):
        if self.label == "total":
            number = re.search(r"[\d,]+", text)
            if number:
                self.total = int(number.group().replace(",", ""))
        elif self.label and self.label.startswith("contribution-day-component-"):
            match = re.match(r"(No|[\d,]+) contributions? on ", text.strip())
            if match:
                self.counts[self.label] = int(match[1].replace(",", "").replace("No", "0"))

    def handle_endtag(self, tag):
        if tag in ("tool-tip", "h2"):
            self.label = None

    def result(self):
        return self.total, [(day, self.counts[key], level)
                            for key, (day, level) in self.cells.items()]


def api(*args, body=None):
    result = subprocess.run(
        [GH, "api", "--hostname", "github.com", *args],
        input=json.dumps(body).encode() if body else None,
        capture_output=True, check=True, timeout=45,
        creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0)
    )
    return result.stdout.decode("utf-8")


def from_github(read_only_token=False):
    headers = api("--include", "user", "--silent")
    match = re.search(r"(?im)^x-oauth-scopes:([^\r\n]*)", headers)
    scopes = {scope.strip() for scope in match[1].split(",")} if match else set()
    if "read:user" not in scopes:
        raise ValueError("A consulta do calendário completo exige read:user.")
    if read_only_token and scopes != {"read:user"}:
        raise ValueError("Use um token dedicado com apenas read:user.")
    query = """query {
      viewer {
        login
        contributionsCollection {
          contributionCalendar {
            totalContributions
            weeks { contributionDays { date contributionCount contributionLevel } }
          }
        }
      }
    }"""
    response = api("graphql", "-f", "query=" + query)
    viewer = json.loads(response)["data"]["viewer"]
    if viewer["login"].lower() != "meunobre":
        raise ValueError("Conta diferente da conta do portfólio.")
    calendar = viewer["contributionsCollection"]["contributionCalendar"]
    days = [(item["date"], item["contributionCount"], LEVELS.index(item["contributionLevel"]))
            for week in calendar["weeks"] for item in week["contributionDays"]]
    return calendar["totalContributions"], days


def validated_days(total, days):
    days = sorted(days)
    if not 365 <= len(days) <= 372 or sum(row[1] for row in days) != total:
        raise ValueError("Calendário incompleto ou divergente. Mantive o arquivo anterior.")
    first = date.fromisoformat(days[0][0])
    data = []
    for i, (day, count, level) in enumerate(days):
        expected = first + timedelta(days=i)
        if day != expected.isoformat() or type(count) is not int or count < 0 or type(level) is not int or level not in range(5):
            raise ValueError("Data, quantidade ou intensidade inválida.")
        data.append({"date": day, "count": count, "level": level})
    return data


def serialize(data):
    return (json.dumps(data, separators=(",", ":")) + "\n").encode()


def publish(data):
    remote = json.loads(api(ENDPOINT + "?ref=main"))
    current = json.loads(base64.b64decode(remote["content"]))
    if data == current:
        return "sem alterações"
    last = data[-1]["date"]
    if last < current[-1]["date"]:
        raise ValueError("O calendário publicado é mais recente.")

    # A autoria separada evita contar a própria sincronização no perfil.
    payload = {
        "branch": "main",
        "sha": remote["sha"],
        "message": f"chore(github): sincroniza contribuições até {last}",
        "author": {"name": "NobreIDE Calendar", "email": "calendar@nobreide.invalid"},
        "content": base64.b64encode(serialize(data)).decode("ascii"),
    }
    api(ENDPOINT, "--method", "PUT", "--input", "-", "--silent", body=payload)
    return "publicado"


def update(args):
    if args.html:
        calendar = Calendar()
        calendar.feed(args.html.read_text(encoding="utf8"))
        total, days = calendar.result()
    else:
        total, days = from_github(args.read_only_token)
    data = validated_days(total, days)
    if args.publish:
        result = publish(data)
    else:
        if TARGET.exists() and data[-1]["date"] < json.loads(TARGET.read_bytes())[-1]["date"]:
            raise ValueError("O calendário salvo é mais recente.")
        target = TARGET.with_suffix(".tmp")
        target.write_bytes(serialize(data))
        target.replace(TARGET)
        result = "arquivo local atualizado"
    return f"{total} contribuições até {data[-1]['date']} · {result}"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--html", type=Path, help="Calendário salvo no navegador")
    mode.add_argument("--publish", action="store_true", help="Atualizar apenas activity.json na main")
    mode.add_argument("--read-only-token", action="store_true", help="Exigir somente read:user")
    parser.add_argument("--gh", default=GH, help="Caminho do GitHub CLI")
    parser.add_argument("--log", type=Path, help="Arquivo de status da última execução")
    args = parser.parse_args()
    GH = args.gh
    try:
        message = update(args)
        status = 0
    except (ValueError, KeyError, IndexError, TypeError, OSError, subprocess.SubprocessError) as exc:
        message = f"Falha na atualização ({type(exc).__name__})"
        status = 1
        if sys.stderr:
            print(exc, file=sys.stderr)
    if args.log:
        args.log.write_text(f"{datetime.now().isoformat(timespec='seconds')} {message}\n", encoding="utf8")
    if sys.stdout:
        print(message)
    sys.exit(status)
