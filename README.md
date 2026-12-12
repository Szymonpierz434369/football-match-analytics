# Kursor – football match statistics & probability model

A web app that pulls match data from a public sports API, builds per-team statistical profiles and estimates the probability of match events (goals, corners, cards, shots, fouls) with Poisson and negative binomial models. Every model change is checked with a backtest on 1,300–1,500 finished matches before it ships.

**Stack:** TypeScript · Next.js · React · SQLite · REST API (ESPN) · Claude API · Chrome extension (JavaScript)

> 🇵🇱 **Po polsku:** aplikacja do analizy statystyk meczów piłkarskich. Pobiera dane z API, liczy prawdopodobieństwa zdarzeń modelem Poissona i ujemnym dwumianowym, a każdą zmianę modelu sprawdza testem wstecznym na ok. 1400 meczach. Pełna instrukcja po polsku: [docs/INSTRUKCJA-PL.md](docs/INSTRUKCJA-PL.md).

---

## What it does

- **Data pipeline:** fetches fixtures and detailed match stats (goals, shots, shots on target, corners, cards, fouls, possession) for ~40 leagues and cups and caches them in a local SQLite database. Finished matches are stored permanently, so repeat analyses are instant.
- **Team profiles:** weighted averages from each team's last 25 matches (a match from 100 days ago counts half), shrunk towards the league mean for small samples and adjusted for opponent strength.
- **Probability model:** Poisson distribution for goals and cards, negative binomial for over-dispersed counts (corners, shots on target, fouls). Outputs 1X2 probabilities, expected goals, and over/under lines for every stat.
- **Backtest & calibration page:** re-runs the model on past matches using only data available before kick-off and reports hit rate with 95% confidence intervals, broken down by event type, league and predicted probability bucket (calibration).
- **Correlation between events:** measures how often pairs of events from the same match happen together (e.g. "both teams score" and "over 2.5 goals" co-occur ~34% more often than if independent).
- **AI assistant:** a Claude-powered chat that reads the computed analysis and explains it in plain language (PL / ES).

```mermaid
flowchart LR
    A[ESPN API] --> B[Data layer<br/>lib/espn.ts, lib/data.ts]
    B --> C[(SQLite cache)]
    C --> D[Team stats<br/>lib/stats.ts]
    D --> E[Model<br/>Poisson / Neg. binomial<br/>lib/model.ts]
    E --> F[Match analysis UI]
    E --> G[Backtest & calibration<br/>lib/backtest.ts]
    F --> H[AI assistant<br/>Claude API]
```

## Analytical work – what I tested

I treated the model like an experiment: change one thing, re-run the backtest, keep it only if it measurably helps. Data were split by time (fit on the older 60% of matches, check on the newer 40%).

| Version | Change | Result on hold-out matches |
|---|---|---|
| v7 | Home/away factor for shots (home teams average 15.4 shots vs 12.8 away) + negative binomial instead of Poisson | Events predicted at 65–88% came in **76.9% vs 76.7% predicted** (before: 69.9% vs 77.5%) – the model stopped being over-confident |
| v8 | 25 matches with time-decay weights instead of the last 10 | Lower error for goals, shots, corners, cards and fouls; top-pick hit rate 80.5% → 80.9% |
| – | Selection thresholds for "highest agreement" picks, tuned on 1,355 matches | 79.2% → 80.3% at the same average fair odds |

**Tested and rejected** (kept as switches in `MODEL_CFG`): Dixon–Coles correction, Platt calibration, blending with market odds, multiplicative attack × defence model, 12–20 matches instead of 10, rest days, league-specific averages. None gave an improvement above ~0.3 percentage points, i.e. within noise.

**Honest limitation:** compared with bookmaker closing odds, the model is *less* accurate on match result and total goals (the market prices those better). Its strength is in secondary stats – fouls, cards, corners and shots on target.

## What I learned

- Turning a messy, unofficial API into clean, typed data (TypeScript types, mapping layer, caching).
- Count-data distributions in practice: when Poisson is enough and when over-dispersion needs a negative binomial.
- Why a backtest must use only pre-match data, and how to read calibration instead of a single accuracy number.
- Integrating an LLM (Claude API) into an app with structured context instead of free-form prompts.

## Project structure

```
app/            pages and API routes (Next.js)
components/     UI: match analysis, AI chat, backtest views
lib/
  espn.ts       API client and data mapping
  data.ts       fetching fixtures and stats
  stats.ts      weighted team averages, opponent strength
  model.ts      Poisson / negative binomial model, events, picks
  backtest.ts   backtest used by the accuracy page
  correlation.ts  co-occurrence of events from the same match
  db.ts         SQLite storage
scripts/        model unit test on synthetic data, i18n check
wtyczka/        Chrome/Edge extension (optional, see docs)
```

## Run locally

Requires Node.js 20+.

```bash
npm install
cp .env.example .env.local   # optional: add ANTHROPIC_API_KEY for the AI chat
npm run dev                  # http://localhost:3000
npm run test:model           # model test on synthetic data
```

Windows users can run `Zainstaluj.bat` once, then `KuponLab.bat`.

## Notes

- Data come from ESPN's public, unofficial API – fine for a personal project, not for commercial use.
- The app does not place bets or handle money. Part of the UI lets you compare model probabilities with bookmaker odds entered by hand (described in the Polish docs). 18+.
- Built with AI pair-programming (Claude); model design, testing decisions and evaluation are my own.
