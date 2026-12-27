# CertTrace — Material Cert & Lot Traceability for a Small Fab Shop

A single-page tool for a one-person sheet-metal cutting shop to answer the
question a customer or an auditor asks sooner or later: **which mill cert
does this part trace back to?**

It logs every sheet lot with its mill cert number, heat number, supplier,
and material, links lots to the parts cut from them and the purchase orders
those parts ship on, and turns any part or PO into a one-click trace report.
It also flags the lots that need attention: certs that are missing, expiring,
or expired, and lots running low while active jobs still draw from them.

## Live demo

Try it here: https://ohbham.github.io/cert-traceability/

The demo runs entirely in your browser with sample data. Nothing is uploaded anywhere.

Note: GitHub Pages is not enabled for this repo yet, so the link above will
show GitHub's "There isn't a GitHub Pages site here" page until Pages is
turned on (Settings, Pages, deploy from the main branch, root folder). Until
then, open `index.html` directly as described below.

## Why I built this

I work as a Customer Success Manager at Amazon Vendor Services, managing 20 vendor accounts and an $850M+ portfolio, and I am also building a one-person sheet-metal manufacturing venture with cutting outsourced through SendCutSend while I work toward my own plasma table. In that venture, material certs and lot traceability from day one are the ticket to ferry and government work. A buyer who can ask "show me the cert for this part" and get an answer in ten seconds is a buyer who trusts the shop. I built CertTrace so every part I ship can be traced back to its mill cert, heat number, and supplier, and so a lot with a missing or lapsed cert never slips into an active order unnoticed.

## Who it is for

A one-person fabrication shop that buys material in sheets, cuts parts to
order, and wants to sell into work where traceability matters: ferry
programs, government jobs, and any customer whose quality program asks for
certs. The seeded demo data is modeled on a Puget Sound shop cutting
aluminum 5052-H32 and 6061-T6, mild steel, stainless 304, copper C110, and
brass C260.

## How to run it

No build step, no server, no dependencies. Two options:

1. **Open it directly:** download or clone this repo and open `index.html`
   in any modern browser.
2. **GitHub Pages:** in the repo, go to Settings → Pages, set the source to
   the `main` branch (root folder), and open the published URL.

Your data is stored in the browser's localStorage, so it persists between
visits on the same machine. Use **Export JSON** to back it up or move it to
another machine, and **Import JSON** to restore it. **Reset demo data**
restores the seeded example lots, parts, and POs.

## Screenshots

Screenshots are coming once the live demo is up.

## Features

- **Dashboard** — lots on record, certs valid, certs expiring or expired,
  open alerts, certs needing attention, lots by material, and trace
  coverage for parts on active POs.
- **Lot Register** — search, filter by material and cert status, add, edit,
  and delete lots. Click any lot to see which parts were cut from it and
  which POs those parts are on. A lot with parts on file cannot be deleted
  until those parts are moved or deleted, because the trace chain must stay
  intact.
- **Parts** — every part is cut from one lot, and the part form enforces
  that the part material and thickness match the lot. Click any part to
  trace it.
- **Purchase Orders** — customer, parts, order and due dates, status. Click
  any PO to trace the whole order back to its mill certs.
- **Trace** — pick a part or a PO and see the full chain: part to lot to
  mill cert to supplier. The trace report is plain text you can copy or
  download as a .txt file and hand to a customer or an auditor.
- **Alerts** — cert missing, cert expired, cert expiring within 30 days,
  lot exhausted, and lot running low, each only when the lot feeds an
  active job, so the list stays about work that is actually at risk.
- **Exports** — full-data JSON export and import, plus the trace report as
  a downloadable text file.

## How cert status works

- **Valid** — a mill cert number is on file and its valid-through date is
  more than 30 days out.
- **Expiring soon** — the cert is valid through a date within the next 30
  days.
- **Expired** — the valid-through date has passed.
- **Missing** — no mill cert number is recorded for the lot.

Status is derived from the dates on the lot, never typed in by hand, so it
cannot drift out of sync with the record.

## How alerts work

An alert fires only when a problem lot is tied to live work: parts cut from
it that appear on an active purchase order. A cert that lapsed on a lot with
no open jobs does not raise an alert, because nothing is at risk. A lot at
25 percent or less of its received sheets counts as running low, and a lot
at zero sheets with parts on active POs counts as exhausted.

## Data model

- **Lot:** lot code, material, thickness, supplier, mill, mill cert number,
  heat number, received date, sheets received, sheets remaining, cert valid
  through date, notes.
- **Part:** part code, name, material, thickness, lot it was cut from,
  quantity.
- **Purchase order:** PO number, customer, parts on the order, order date,
  due date, status (Active, Shipped, Delivered, Cancelled).

## Demo data note

The seeded lots, parts, and POs are realistic example data for a demo, not
a real shop's records. Supplier and mill names are real companies, but the
cert numbers, heat numbers, customers, and quantities are invented. Replace
them with your real records.

## Built with

Plain HTML, CSS, and JavaScript — no frameworks, no build step, no external
fonts or libraries, so the page works offline and on GitHub Pages as-is.

Built with AI assistance (Muse) as a portfolio project. Max Parmacek
reviewed the scope and the domain details; the cert workflow and the seeded
data are his shop's real materials and part types.
