# Dokan_Ghor

**Shop management for a Bangladeshi clothing store — inventory, point of sale, website orders, staff, and payroll in one system.**

[![Java](https://img.shields.io/badge/Java-21-ED8B00?logo=openjdk&logoColor=white)](https://openjdk.org/)
[![Spring Boot](https://img.shields.io/badge/Spring_Boot-3-6DB33F?logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Flyway-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![React](https://img.shields.io/badge/React-Vite-61DAFB?logo=react&logoColor=black)](https://react.dev/)

> **Status:** Version 2.4 release candidate, still in progress. The next milestone is the 2.5 single-shop pilot. This is a portfolio/development project — it is not yet running a real shop in production, and the demo uses sample information only (transaction writes are blocked in demo mode).

Start with [Windows setup](START_HERE.md), the [small milestones](docs/milestones.md), and the [editable tracker](docs/milestones.csv).

## Table of Contents

- [The Problem](#the-problem)
- [Why Dokan_Ghor](#why-dokan_ghor)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Getting Started](#getting-started)
- [Testing](#testing)
- [Current Status](#current-status)
- [Roadmap](#roadmap)

## The Problem

A small clothing shop tracks sizes, colours, stock, sales, staff shifts, and salaries across notebooks and spreadsheets. The same product exists in many size/colour variants, walk-in sales and online orders draw from the same shelves, and end-of-month payroll means reconciling attendance by hand.

Dokan_Ghor ("shop house") brings those records into one system designed for how a single Bangladeshi clothing shop actually operates.

## Why Dokan_Ghor

- **Variant-first inventory** — clothing is managed by size and colour, including per-unit QR codes, not as flat product counts.
- **Counter and website together** — in-store POS sales and public storefront orders share one inventory and one order pipeline.
- **Staff operations included** — attendance, leave, advances, and payroll live beside sales instead of in a separate spreadsheet.
- **Serious backend** — Java 21 / Spring Boot with versioned PostgreSQL migrations (Flyway, currently V15), built to be piloted in a real shop.

## Features

- **Catalog & inventory** — products with size/colour variants, stock levels, low-stock awareness, and QR-coded individual units
- **Point of sale** — in-store billing with invoice printing and a daily operations view
- **Public storefront** (`/store`) — customer-facing shop with website orders flowing into the same backend
- **Orders** — website and counter orders with status tracking
- **Staff management** — employee records, attendance, leave, and salary advances
- **Payroll** — monthly salary calculation from attendance and advances
- **Reports** — sales and stock reporting for the owner
- **Demo mode** — sample-data preview (`npm run ui`) that blocks transaction writes

## Tech Stack

| Layer | Technology |
| --- | --- |
| Backend | Java 21, Spring Boot 3, Spring Data JPA, Spring Security |
| Database | PostgreSQL with Flyway migrations (V15) |
| Frontend | React (JSX/TSX) with Vite, Tailwind CSS |
| Tooling | Maven, Docker / Docker Compose, Node.js for UI preview |

## Architecture

```mermaid
flowchart LR
    Owner[Owner / staff] --> CRM[CRM & POS<br/>apps/web /]
    Customer[Customer] --> Store[Public storefront<br/>apps/web /store]
    CRM --> API[Spring Boot API<br/>Java 21]
    Store --> API
    API --> Sec[Spring Security<br/>roles & auth]
    API --> DB[(PostgreSQL<br/>Flyway migrations)]
```

The shared JavaScript entry (`apps/web/src/boot.js`) selects the CRM at `/` or the public shop at `/store`; the CRM entry is `apps/web/src/main.js` and the storefront starts in `apps/web/src/Store.tsx`. Vite and Spring generate the browser document in memory.

## Getting Started

See [START_HERE.md](START_HERE.md) for the full Windows setup. In short:

```bash
# Backend + database (Docker)
docker compose up

# Or run the backend with Maven against your PostgreSQL
./mvnw spring-boot:run

# Frontend UI preview with sample data
npm run ui
```

For the packaged review build, run `node Dokan_Ghor_Studio.js` from the review ZIP and open the printed URL. Use sample information only in demo mode.

## Testing

Backend tests run with Maven:

```bash
./mvnw test
```

Database changes are versioned as Flyway migrations, so schema evolution is reviewed and repeatable. No CI workflow is configured in this repository yet.

## Current Status

- ✅ Inventory, POS, storefront orders, staff, attendance, and payroll implemented
- ✅ Flyway schema at V15; Docker-based local setup
- 🚧 2.4 release candidate; preparing the 2.5 single-shop pilot
- ℹ️ Not yet in production use at a real shop

## Roadmap

1. **2.5 single-shop pilot** — deploy for one real clothing shop and harden from daily use.
2. **CI pipeline** — Maven tests and frontend build on every push (GitHub Actions).
3. **Payments** — mobile-banking/card payment recording for website orders.
4. **Owner reporting** — richer profit, stock-ageing, and staff-cost reports.

---

Built by [Safkat Khan](https://github.com/0xSafkat20). See [docs/](docs/) for milestones and planning.
