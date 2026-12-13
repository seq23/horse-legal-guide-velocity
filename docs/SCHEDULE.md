# Schedule

Every scheduled GitHub Actions job in this repo. Times are Central (America/Chicago): each
`schedule:` entry carries `timezone: America/Chicago`, which GitHub Actions honours, so the clock
change in March and November no longer moves a job. Rebalanced 1 Nov 2026 (owner-approved weekly
schedule); see the notes below for what moved.

| Job | Workflow | When | Cron |
|---|---|---|---|
| Agency Search Monitor | `agency-search-monitor.yml` | Tue 09:17 CT | `17 9 * * 2` |
| Approved Content Email | `approved-content-email.yml` | every day 09:17 CT | `17 9 * * *` |
| Entity Backlink Watch | `entity-backlink-watch.yml` | Fri 07:20 CT | `20 7 * * 5` |
| Public Signal Processing | `public-signal-processing.yml` | Mon–Fri 08:30 CT | `30 8 * * 1-5` |
| Search Loop | `search-loop.yml` | every day 13:23 UTC (07:23 CST / 08:23 CDT) | `23 13 * * *` |
| Self-Heal Loop | `self-heal-loop.yml` | Wed 07:41 CT, also on pushes to main that touch the lane | `41 7 * * 3` |

## Notes

- Monday 04:00–08:00 CT is kept clear: this repo's Monday jobs moved to quiet early-morning
  slots Tuesday–Saturday on 1 Nov 2026.

## Moved on 1 Nov 2026
- Entity Backlink Watch: Monday → Friday 07:20 CT.

## On demand

Draft Queue Refresh (`drafts-refresh.yml`) and Editorial Continuity Sidecar
(`editorial-continuity.yml`) have run on demand since their schedules were removed on 3 Nov 2026.
