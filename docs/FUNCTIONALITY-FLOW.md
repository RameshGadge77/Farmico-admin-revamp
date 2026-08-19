# Farmico Admin Panel — How It Works

This is a guide for the Farmico operations team. It explains what the admin panel is for, how each section is used, and how your actions show up in the marketplace app.

---

## What the admin panel is for

The admin panel is the control room for the Farmico marketplace. From here the team:

- Sets up what can be traded (commodities, categories, products, warehouse lots)
- Approves sellers’ listings before they go live
- Reviews new users and their KYC documents
- Approves fund requests
- Grades lot quality and issues certificates
- Watches live deals between buyers and sellers

Buyers, sellers, and brokers use the **mobile app**. They do not log into this panel.

---

## Quick glossary

| Term | Plain meaning |
| --- | --- |
| **Commodity** | The broad type of goods, e.g. Spices, Grains, Pulses |
| **Category** | A group under a commodity, e.g. Turmeric, Cardamom. This is also what appears as tiles on the app home screen |
| **Packaging** | How the goods are packed, e.g. 25 kg bag, with a default quantity |
| **Quality** | Grade label for the product, e.g. FAQ, Premium |
| **Product** | A tradeable combination: commodity + packaging + category + quality |
| **Storage unit** | A warehouse or cold store |
| **SKU** | A specific warehouse lot (receipt + product + store + expiry + brand) |
| **Listing** | A seller’s offer to sell a SKU. It only appears in the app after two admin approvals |
| **Platform user** | A buyer, seller, or broker in the app |
| **Admin** | Someone on your team who logs into this panel |

---

## Signing in

1. Open the admin panel login page.
2. Enter your work email and password (password must be at least 8 characters).
3. You land on the **Dashboard**.
4. Use **Sign out** in the top bar when you are done.

Anyone with an admin login can see every section of the panel.

---

## Menu at a glance

| Section | What you do here |
| --- | --- |
| **Dashboard** | See totals: users, products, commodities, pending users |
| **Users** | Search and manage app users; ban or unban |
| **Pending Users** | Review KYC and approve or reject new users |
| **Funds** | Approve or reject money-add requests |
| **Lead Forms** | Read enquiries about trade finance; download a spreadsheet |
| **Deal Rooms** | Watch ongoing and completed trades |
| **Pending Listings** | Approve or reject seller listings (two stages) |
| **Commodities** | Add / edit the top-level goods types |
| **Products** | Build the tradeable catalog |
| **Create SKU** | Register warehouse lots |
| **Attributes** | Set packaging, quality grades, and categories (including category pictures) |
| **Storage Units** | Register warehouses and cold stores |
| **Quality Test** | Grade live lots and download certificates |
| **Admins** | Add or remove people who can use this panel |

Two extra screens are reached from **Products**, not from the side menu:

- **Listings** for one product — live offers already on the market
- **Pending** for one product — the same approval queue, filtered to that product

---

## The two main daily flows

### 1. Get a product onto the marketplace

Do these steps in order. The first five are setup. The seller then lists in the app. You approve twice. Then it is live.

```mermaid
flowchart LR
  A[Add commodity] --> B[Add packaging, quality, category]
  B --> C[Create product]
  C --> D[Add warehouse]
  D --> E[Create SKU]
  E --> F[Seller lists in the app]
  F --> G[You approve Stage 1]
  G --> H[You approve Stage 2]
  H --> I[Live in the marketplace]
```

| Step | Where | What you do |
| --- | --- | --- |
| 1 | **Commodities** | Add the goods type and keep it active |
| 2 | **Attributes** | Add packaging (with default quantity), quality grade, and category (with a picture for the app tiles) |
| 3 | **Products** | Combine commodity + packaging + category + quality, and set the lowest quantity that can be traded |
| 4 | **Storage Units** | Add the warehouse or cold store (address and capacity) |
| 5 | **Create SKU** | Register the lot: receipt ID, product, store, expiry date, brand |
| 6 | *(app)* | The seller creates a listing against that SKU |
| 7 | **Pending Listings → Stage 1** | Check quantity, seller, receipt, store, and expiry. Approve or reject with a reason |
| 8 | **Pending Listings → Stage 2** | Check description and photos / documents / videos. Approve or reject with a reason |
| 9 | **Quality Test** *(optional)* | Grade the lot and issue a certificate |
| 10 | **Deal Rooms** | Watch the trade once buyers and sellers match |

**Shortcuts:** from **Products**, open **Listings** or **Pending** to work on one product only.

If a commodity, product, warehouse, or SKU is missing, the seller cannot list that goods combination.

---

### 2. Onboard a user and credit funds

```mermaid
flowchart LR
  A[User signs up in the app] --> B[You review KYC]
  B -->|Approve| C[User appears in Users]
  B -->|Reject| D[User cannot trade]
  C --> E[User requests funds]
  E --> F[You approve or reject]
  F -->|Approve| G[Balance updates]
```

| Step | Where | What you do |
| --- | --- | --- |
| 1 | *(app)* | User registers and submits Aadhaar, PAN, and GST |
| 2 | **Pending Users** | Open **Details**, check documents, then **Approve User** or **Reject User** (reason required) |
| 3 | **Users** | Find the user, see licence type and available funds, ban or unban if needed |
| 4 | *(app)* | User requests to add funds |
| 5 | **Funds** | **Approve** or **Reject** |
| 6 | **Users** | Available funds should now show the new balance |

Until KYC is approved, the user cannot trade. Until funds are approved, a buyer cannot pay.

**Lead Forms** is a separate inbox for people interested in trade finance. You can search and download a spreadsheet. It does not approve KYC or funds.

---

## Each screen, in plain language

### Dashboard

A snapshot of the platform: how many users, products, commodities, and users waiting for approval. Nothing is changed here — it is for a quick look at the start of the day.

---

### Commodities

The top of the catalog (Spices, Grains, and so on).

- Add, edit, or remove a commodity
- Mark it active or inactive
- Only **active** commodities can be used when you create a product
- The commodity name is also used when Quality Test looks up the benchmark for that goods type

---

### Attributes

Reusable labels that products pick from. There are three kinds:

| Kind | Used for | Extra |
| --- | --- | --- |
| **Packaging** | How it is packed | Default quantity (shown later on the SKU as e.g. 25 kg / Bag) |
| **Quality** | Grade of the goods | — |
| **Category** | Group on the app home screen | **Picture** — JPEG, PNG, or WEBP, up to 5 MB. This is the image on the marketplace category tile |

If you turn an attribute **inactive**, it stays in this list but no longer appears when you create a product.

Category pictures are for the catalog. Photos a seller uploads with a listing are reviewed separately in Stage 2.

---

### Products

The actual items that can be traded.

When you add a product you choose:

- Commodity
- Packaging
- Category
- Quality
- Lowest tradeable unit (smallest quantity that can be bought or sold)
- Description

From each product row you can open **Listings** to see live offers for that item.

---

### Storage Units

Warehouses and cold stores.

You record store ID, type (warehouse or cold storage), full address, and capacity (units, kg, litres, or cubic metres). A SKU must be tied to one of these stores.

---

### Create SKU

A SKU is one physical lot in a warehouse.

You record:

- Receipt ID
- Product
- Storage unit
- Expiry date
- Brand name

Sellers list against SKUs. Pending and live listing screens show the SKU, receipt, store, and expiry.

---

### Pending Listings

Every new seller listing waits here until you approve it twice.

| Stage | What you check | What happens next |
| --- | --- | --- |
| **Stage 1** | Seller, SKU, receipt, store, quantities, expiry | Approve → moves to Stage 2. Reject → seller sees your reason |
| **Stage 2** | Same as Stage 1, plus description and media (images, documents, videos) | Approve → listing goes live in the app. Reject → seller sees your reason |

Use **Approve** or **Reject** on each row. Reject always needs a reason.

---

### Product listings (from Products → Listings)

Live offers for one product. Here you can:

- Change available units, listed quantity, expiry, status (active / inactive / fully listed), or description
- Remove a listing
- Jump to that product’s pending queue

This is after approval. You are adjusting what is already on the market.

---

### Quality Test

Used after a listing is live. You grade the lot; this is **not** part of Stage 1 or Stage 2.

For each lot you can:

- Search by commodity, product, SKU, or listing
- **Grade lot** — inspection date, grader name, grade (A / B / C / Rejected), score, pass/fail, photos, notes
- **View results** — compare your photos with the commodity benchmark photos and documents
- **Generate certificate**, then download or share it

Grades A, B, C, and Rejected fill in a score automatically (90 / 75 / 60 / 0). You can still adjust the score.

The certificate is for your team to download or share. It does not by itself approve or reject a listing.

---

### Users

All approved app accounts.

- Search and filter by type: Buyers, Sellers, Buyer + Seller, Brokers
- See name, email, licence, available funds, and status
- You can add a user (name, email, password, role)
- You cannot delete a user from here — use **Ban** or **Unban**
- Ban marks the account inactive so they cannot use the marketplace

---

### Pending Users

New sign-ups waiting for KYC review.

Open **Details** to see:

- Name, email, designation, company, date of birth, address
- Aadhaar (number, age band, gender, state, mobile, verification status)
- PAN (number, name, gender, last update, verification status)
- GST (number, status, legal/trade name, registration date, constitution, taxpayer type, business address, nature of business)

Then **Approve User** or **Reject User**. A reject needs a reason.

Approved users move to **Users** and can request funds, list goods, and trade.

---

### Funds

Money-add requests from users.

Each row shows the user, amount, and status. **Approve** credits their available funds. **Reject** closes the request.

---

### Lead Forms

Enquiries from people (including visitors who are not logged in) about products and trade finance.

You can search, browse, and **Download CSV**. Nothing is approved or rejected here — it is a follow-up list for sales and operations.

---

### Deal Rooms

A live view of trades once a buyer and seller have matched in the app.

You can see:

- Deal code, status, product, quantity and price
- Buyer and seller
- Whether a broker is involved, and commission
- How far each side has completed coordination
- When it was last updated or closed

Filter by status (open, in negotiation, agreed, completed, cancelled, disputed, and similar) or search. **Download CSV** if you need a report.

You watch deals here. You do not create, close, or message from this screen.

---

### Admins

People on your team who can sign into this panel.

Add name, email, password, role (admin or superadmin), and status (active or inactive). Edit or remove accounts as the team changes.

This is separate from app users. An “admin” created under **Users** is not the same as someone who logs into this panel.

---

## How this shows up in the app

| You do this in admin | Users see this in the app |
| --- | --- |
| Add a category with a picture | Category tile on the marketplace home |
| Create a product and SKU | Seller can list that lot |
| Approve listing Stage 2 | Offer appears in browse and trading |
| Reject a listing | Seller sees your reason |
| Change listed quantity or status | Live stock on the market updates |
| Approve KYC | User can operate as buyer / seller / broker |
| Approve funds | Buyer’s balance increases and they can trade |
| Ban a user | Account can no longer use the marketplace |
| Grade a lot | Quality score is stored on the listing; certificate is for your team |

---

## Suggested daily checklist

**Morning**

1. Open **Dashboard** for totals
2. Clear **Pending Users** (KYC)
3. Clear **Funds**
4. Clear **Pending Listings** Stage 1, then Stage 2

**As needed**

5. Add commodities, attributes, products, warehouses, and SKUs before sellers list
6. Use **Quality Test** on live lots that need a grade or certificate
7. Check **Deal Rooms** for stuck or disputed trades
8. Follow up **Lead Forms** and export if needed
9. Ban / unban from **Users** if an account must be stopped
