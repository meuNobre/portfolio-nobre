import base64
import json
import unittest
from datetime import date, timedelta
from unittest.mock import patch

from scripts import update_calendar as calendar


def sample():
    start = date(2025, 1, 1)
    return [((start + timedelta(days=i)).isoformat(), 1, 2) for i in range(365)]


def remote(data):
    return json.dumps({
        "content": base64.b64encode(calendar.serialize(data)).decode(),
        "sha": "last-blob",
    })


class CalendarTests(unittest.TestCase):
    def test_checked_in_snapshot_contains_only_aggregates(self):
        data = json.loads(calendar.TARGET.read_bytes())
        rows = [(day["date"], day["count"], day["level"]) for day in data]
        self.assertEqual(calendar.validated_days(sum(row[1] for row in rows), rows), data)

    @patch.object(calendar, "api")
    def test_actions_refuse_overprivileged_credentials(self, api):
        api.return_value = "X-OAuth-Scopes: repo, read:user"
        with self.assertRaisesRegex(ValueError, "apenas read:user"):
            calendar.from_github(read_only_token=True)
        api.assert_called_once_with("--include", "user", "--silent")

    def test_incomplete_or_inconsistent_data(self):
        days = sample()
        for rows in [days[:-1], days[1:] + days[-1:], days + [days[-1]]]:
            with self.assertRaises(ValueError):
                calendar.validated_days(365, rows)

    @patch.object(calendar, "api")
    def test_wrong_account_or_missing_scope(self, api):
        api.return_value = "X-OAuth-Scopes: repo"
        with self.assertRaises(ValueError):
            calendar.from_github()
        api.side_effect = ["X-OAuth-Scopes: read:user", '{"data":{"viewer":{"login":"other"}}}']
        with self.assertRaises(ValueError):
            calendar.from_github()

    @patch.object(calendar, "api")
    def test_unchanged_data_skip_write(self, api):
        days = calendar.validated_days(365, sample())
        api.return_value = remote(days)
        calendar.publish(days)
        api.assert_called_once_with(calendar.ENDPOINT + "?ref=main")

    @patch.object(calendar, "api")
    def test_older_snapshot_cannot_overwrite_main(self, api):
        days = calendar.validated_days(365, sample())
        api.return_value = remote([{"date": "2026-01-01"}])
        with self.assertRaises(ValueError):
            calendar.publish(days)
        self.assertEqual(api.call_count, 1)

    @patch.object(calendar, "api")
    def test_only_aggregates_leave_machine(self, api):
        days = [{"date": day, "contributionCount": count,
                 "contributionLevel": calendar.LEVELS[level], "name": "private"}
                for day, count, level in sample()]
        graph = {"data": {"viewer": {"login": "meuNobre", "contributionsCollection": {
            "contributionCalendar": {"totalContributions": 365, "weeks": [{"contributionDays": days}]}
        }}}}
        api.side_effect = ["X-OAuth-Scopes: read:user", json.dumps(graph),
                           remote([{"date": "2025-01-01"}]), ""]
        calendar.publish(calendar.validated_days(*calendar.from_github(read_only_token=True)))
        args, kwargs = api.call_args
        self.assertEqual(args[0], "repos/meuNobre/portfolio-nobre/contents/assets/activity.json")
        body = kwargs["body"]
        self.assertEqual((body["branch"], body["sha"]), ("main", "last-blob"))
        data = json.loads(base64.b64decode(body["content"]))
        self.assertEqual(data, calendar.validated_days(365, sample()))
        self.assertTrue(all(set(day) == {"date", "count", "level"} for day in data))
