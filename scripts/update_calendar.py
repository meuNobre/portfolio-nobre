"""Gera um calendário estático sem informações sobre repositórios ou autores."""

import argparse
import json
import re
import subprocess
from datetime import date, timedelta
from html.parser import HTMLParser
from pathlib import Path

TARGET = Path(__file__).resolve().parents[1] / "assets" / "activity.json"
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


def from_github():
    scopes = subprocess.check_output(
        ["gh", "api", "--include", "user", "--silent"], text=True
    )
    if not re.search(r"(?im)^x-oauth-scopes:.*\bread:user\b", scopes):
        raise SystemExit("Falta read:user no gh. Use a exportação HTML do calendário autenticado.")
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
    response = subprocess.check_output(["gh", "api", "graphql", "-f", "query=" + query])
    viewer = json.loads(response)["data"]["viewer"]
    if viewer["login"].lower() != "meunobre":
        raise SystemExit("Conta diferente da conta do portfólio.")
    calendar = viewer["contributionsCollection"]["contributionCalendar"]
    days = [(item["date"], item["contributionCount"], LEVELS.index(item["contributionLevel"]))
            for week in calendar["weeks"] for item in week["contributionDays"]]
    return calendar["totalContributions"], days


def write_activity(total, days):
    days = sorted(days)
    if not 365 <= len(days) <= 372 or sum(row[1] for row in days) != total:
        raise ValueError("Calendário incompleto ou divergente. Mantive o arquivo anterior.")
    first = date.fromisoformat(days[0][0])
    data = []
    for i, (day, count, level) in enumerate(days):
        expected = first + timedelta(days=i)
        if day != expected.isoformat() or type(count) is not int or count < 0 or level not in range(5):
            raise ValueError("Data, quantidade ou intensidade inválida.")
        data.append({"date": day, "count": count, "level": level})
    target = TARGET.with_suffix(".tmp")
    target.write_text(json.dumps(data, separators=(",", ":")) + "\n", encoding="utf8")
    target.replace(TARGET)
    print(f"{total} contribuições em {len(days)} dias, de {first} até {days[-1][0]}.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--html", type=Path, help="Calendário do GitHub salvo no navegador")
    args = parser.parse_args()
    if args.html:
        calendar = Calendar()
        calendar.feed(args.html.read_text(encoding="utf8"))
        write_activity(*calendar.result())
    else:
        write_activity(*from_github())
