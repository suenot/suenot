# Copy notes

Almost every word in the README comes from suenot.com through `/profile.json`
(name, tagline, description, badge, section kickers, headings and intros, stat
labels, project texts, posts, motto). Edit the site, not this repo.

The generator adds only a few labels of its own. Record of how they were chosen:

## Link card for the site

Meaning: the first card opens the personal site, where everything else lives.
Variants: "Site", "Website", "Home", "suenot.com", "Web", "Homepage", "Portfolio",
"More", "About", "Everything". Winner: **Site** as the mono label with
**suenot.com** as the handle, matching the other cards (channel name, then handle).

## Activity line

Meaning: how much code, over what period, from where.
Variants: "contributions in the last year", "commits this year", "last 12 months",
"contributions, 365 days", "code activity, last year", "yearly contributions",
"contributions since <date>", "activity over a year", "in the past year",
"this year in code". Winner: **contributions in the last year**: it is the
GitHub term, exact about the window, and the site's intro already says
"GitHub and GitLab".

Busiest day (1.1.0, on the beacon over the tallest block). Meaning: the peak,
its size and its date. Variants: "busiest day <date> · <n>", "<n> · <date>",
"<date>: <n>", "peak <n>", "record <n>", "most in a day: <n>", "<n> on <date>",
"top day <date>", "<n> contributions, <date>", "max <n> (<date>)". Winner:
**<n> on <Mon D, YYYY>**: the beacon already shows which day is the busiest,
so the label only gives the number and the date, and reads as a phrase.
The year is there because the window crosses New Year: on Dec 12, 2026
a bare "Dec 31" reads as a date still to come.
The legend keeps GitHub's "Less / More", which readers already know.

Under the city (1.1.0). Meaning: the year was steady work, not a few bursts.
Variants for the three numbers: "active days / longest streak / current
streak", "days with commits / best run / running now", "days coding / days in
a row / streak now", "working days / record streak / live streak", "days
shipped / longest run / current run". Winner: **active days, longest streak,
current streak**: GitHub's own terms, nothing to decode.

## Last 30 days

Meaning: what is being built right now, in public, and how much.
Kicker variants: "Last 30 days", "This month", "Now working on", "Recent
commits", "Current focus", "Past 30 days", "Lately", "Where the commits went",
"Active repos", "30-day focus", "In progress". Winner: **Last 30 days**: exact
about the window, the same wording as "in the last year" above it, and it
claims nothing the numbers do not show.

Summary variants: "<n> commits in <m> public repos", "<n> commits, <m> repos",
"<m> repos, <n> commits", "<n> public commits", "commits across <m> repos",
"<n> commits this month", "<m> repos touched". Winner: **<n> commits in <m>
public repos**: both numbers, and it says that private repos are left out
(their names never reach the README).

## Languages bar

Meaning: what the public code is written in, by size.
Label variants: "Languages", "Code on GitHub", "Public code", "By language",
"Written in", "Language mix", "Code by language", "Repos by language", "Open
source code", "GitHub languages", "Bytes by language". Winner: **Code on
GitHub**: names where the numbers come from and does not repeat the next row,
"Languages", which is the site's own list. Markup, notebooks and build files
(HTML, CSS, Jupyter, TeX, Makefile, Dockerfile) are left out: in these repos
they are mostly generated pages and saved outputs and would outweigh the code.

## Footer

"profile v<version>" shows which build of this generator drew the README,
so a screenshot maps to a changelog entry.
