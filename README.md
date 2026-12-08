# Pocket

Personal finance app and selected financial logic. A project by Anmol Agarwal.

## Problem

Balances, bills, shared purchases, and card rewards are hard to compare across separate records.

## What I did

Built a JavaScript app with cash-flow forecasts, budgets, payment plans, expense splits, reward comparisons, currency handling, and encrypted per-user sync.

## Result

A working app at [pocketuno.com](https://pocketuno.com/). This repository contains selected financial logic, not the complete deployed application.

## Explore

[View the project](https://anmol-agarwal.com/projects/pocket.html) · [Portfolio](https://anmol-agarwal.com/)

## Tools and methods

JavaScript; Cloudflare Workers; D1; Firebase Authentication.

## Source included

`src/` contains actual payoff projection, pay schedules, paycheck reconciliation, currency validation, and FX conversion selected from Pocket. Only browser import cache suffixes were removed for Node compatibility.

The full UI, authentication, bank connections, cloud storage, and notification delivery are not included in this excerpt.

## Run

Use Node.js 20 or newer. No package installation or credentials are needed.

```sh
node --test test/*.test.mjs
```

Tests use synthetic records and example exchange rates, not personal transactions or live rates.
