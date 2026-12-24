# DattaNirmal Farms — Project and Backend Guide

This guide explains the live website, its database, the Admin Panel, and what still needs to be set up. It is written for day-to-day use without coding.

## 1. Website and customer journey

The site is built with React and TanStack Start and uses Lovable Cloud for sign-in and stored records. The public website is [https://dattanirmalkokanistore.com](https://dattanirmalkokanistore.com/). Its main pages are:

| Page | Address | Purpose |
| --- | --- | --- |
| Home | `/` | Shop highlights, Coming Soon announcements, and seasonal email-interest form |
| Shop | `/shop` | Browse live products, filter and sort |
| Product | `/product/<product-name>` | Product details and size/variant choices |
| Cart | `/cart` | Review basket before checkout |
| Checkout | `/checkout` | Enter contact, delivery, and intended payment method |
| Sign in | `/auth` | Create an account or sign in |
| Account | `/account` | Profile and the signed-in customer's orders |
| Contact | `/contact` | Send a message to the business |
| Admin Panel | `/admin` | Orders, Products & Stock, Coming Soon, and Leads / Enquiries |
| Other information | `/about`, `/farms`, `/blog`, `/devgad-mangoes`, `/kokani-products` | Business, farm, and product information |

```text
Customer → Website → Lovable Cloud sign-in and server actions → Database records → Customer account / Admin Panel
```

1. A customer browses the catalogue. The basket is kept in that visitor's browser.
2. The customer signs in before placing an order.
3. Checkout saves the order and its line items to the database.
4. The customer sees their own orders in `/account`; admins use `/admin` to review orders and update their status.
5. Contact and newsletter submissions are saved as enquiries and appear in the Admin Panel.

## 2. Sign-in and administrator access

- Sign in at [https://dattanirmalkokanistore.com/auth](https://dattanirmalkokanistore.com/auth). Email/password and Google sign-in are available.
- Customers may view their own profile and orders. Protected pages send signed-out visitors to sign-in.
- Admin access is assigned separately and checked on the server; a normal customer cannot gain access by changing the page in their browser.
- The two existing admin accounts are `sampadakuveskar505@gmail.com` and `shubhamprabhu5909@gmail.com`. They use their own account credentials; no duplicate accounts are needed.
- After a role change, sign out and back in to refresh the session. Then open [https://dattanirmalkokanistore.com/admin](https://dattanirmalkokanistore.com/admin), or choose Admin Panel from the account page.

## 3. Where records are stored

Open **View Backend** in the Lovable project to browse the database in a table view. This project uses Lovable Cloud; do not use a separate database dashboard. To find the newest records, sort the relevant table by `created_at` from newest to oldest.

| Table | Contents | Access summary |
| --- | --- | --- |
| `profiles` | Customer's account name and phone | The signed-in customer can view or update their own profile |
| `user_roles` | `customer` or `admin` role for each account | Customers can read their own role; role changes are not managed from the storefront |
| `products` | Product name, category, base price, MRP, stock, and active/hidden setting | Active product data is public; admins can manage all products |
| `orders` | Customer contact and delivery address, delivery choice, chosen payment method, totals, status, and date | The customer and admins can read; admins can update order status |
| `order_items` | Product name, selected variant, quantity, and unit price for each order | Access follows the parent order |
| `enquiries` | Contact/newsletter name, email, optional phone, subject, message, status, and date | Public form submissions are accepted; only admins can view and update saved enquiries |
| `seasonal_announcements` | Upcoming item name, description, expected month, and homepage visibility | Published announcements are public; admins manage all announcements |

Account creation makes a profile and a `customer` role. The admin role is separate from customer data, so an admin can also shop with the same account.

## 4. Orders: what is recorded and how to find new ones

1. A customer adds items to `/cart`, signs in, and completes the steps at `/checkout`.
2. An order row is saved in `orders`; each product choice is a row in `order_items`.
3. In `/admin`, open **Orders**. The list shows order number, customer name and email, city, total, date, and status. Use the status menu to update the order.
4. In **View Backend**, `orders` contains the customer's phone, full delivery address, payment choice, amounts, status, and timestamp. Use `order_items` for the item/variant/quantity rows.
5. A newly placed order starts with status `placed`. The Admin Panel lists recent orders first. Order statuses also include `confirmed`, `packed`, `shipped`, `out_for_delivery`, `delivered`, and `cancelled`.

### Important checkout limits

- The checkout stores the selected payment method (`upi`, `card`, `netbanking`, or `cod`), but there is no payment provider connected. The site does not collect a payment or verify whether money was received. There is no separate payment-status field, so do not treat an order's delivery status as a paid/unpaid result.
- Standard delivery is ₹120, free when the basket is more than ₹2,500; express delivery is ₹350.
- The order action totals the item prices it receives from checkout. It does not re-read and verify each price or stock quantity against the products table when saving. This is a known checkout integrity item to resolve before relying on online payments; contact the project owner before accepting a disputed amount as final.
- The Admin Panel order list is a summary. Full address and item rows are available in **View Backend**; there is not currently a detailed order view in `/admin`.

## 5. Leads and seasonal updates

- A contact-form message is saved as a new row in `enquiries`.
- The Home page's seasonal-updates email box saves an enquiry with subject **Newsletter subscription**. It is an interest list stored with enquiries, not an email-marketing service; no automatic newsletter is sent.
- In `/admin`, open **Leads / Enquiries**. New entries have status `new`; admins can change them to `contacted` or `closed`.
- The current Admin Panel shows up to 200 most recent enquiries. For older records, use **View Backend** and sort `enquiries` by `created_at` descending.
- A recent available security scan reported a warning because public forms are allowed to submit enquiry records. This is needed for visitor forms, but may allow spam submissions. Reading or changing saved enquiries remains admin-only. Add anti-spam/rate-limiting protection before treating the form as resistant to automated spam.
- No email or SMS notification is currently sent for a new lead or order. Check `/admin` regularly.

### Editing Coming Soon items

1. Sign in with one of the admin accounts and open `/admin`.
2. Choose **Coming Soon**.
3. Enter the product name, short description, expected month, and whether to show it on the homepage; save it.
4. Use **Edit**, **Hide/Show**, or **Remove** to manage an announcement later.

These announcements are stored separately from products for sale. They do not have prices or stock and do not enter the cart or checkout. The FSSAI footer label remains **Pending** until the issued registration number is provided; no number has been made up.

## 6. Products and variants

- `/shop` and product pages use the existing product table for the live base price, MRP, stock, and active/hidden state. Updates made under **Products & Stock** affect the storefront after its live data refreshes.
- To change a base price, stock, or visibility: `/admin` → **Products & Stock** → make the change → **Save**.
- Product photos, descriptions, ratings, and variant names/price differences come from the website catalogue. The database has one base price per product, not separate rows for every package size. The storefront adjusts variant prices relative to that live base price; per-variant prices are not independently managed in the Admin Panel.
- Seasonal announcements are not purchasable products and should not be added as product rows until they are actually for sale.

## 7. Business contact and notifications

- Phone/WhatsApp: **+91 9284821855**
- Email: **shubhamprabhu5909@gmail.com**
- The footer shows **FSSAI registration number: Pending** until the issued number is supplied.
- Email alerts require a sender domain the business owns. A Gmail address is a contact address, not a sender domain. Once a domain is owned and set up for app email, order and lead notifications can be considered; they are not currently active.

## 8. Publishing and buying a custom domain

The website is already publicly available at [https://dattanirmalkokanistore.com](https://dattanirmalkokanistore.com/). Editing the project preview does not automatically replace the live version.

### Publish saved website changes

1. In Lovable, open the project and choose **Publish**.
2. Review the preview and choose **Publish changes**.
3. Open `https://dattanirmalkokanistore.com/` to confirm the published version.

The latest edits are still unpublished as of this guide. Publishing was not performed as part of this documentation work.

### Buy a domain through Lovable

Buying a domain requires a paid plan and workspace owner/admin access. In Lovable, open **Project Settings → Project → Domains → Buy new domain**, search for the name, select it, enter the required contact/payment details, and complete checkout. Lovable sets up DNS for domains purchased there. Domain purchase and connection have not been done for this project.

If the domain is registered elsewhere, use **Connect Domain** in Project Settings → Project → Domains and follow the DNS records shown in that setup screen at the provider managing the domain's DNS. Do not copy DNS values from an old guide; use the current on-screen instructions.

## 9. Security and account-care notes

- Customer records, orders, and admin actions are protected by database access rules and server-side role checks. Do not share administrator passwords.
- Only a publishable key is intended for browser use. Private service credentials must never be copied into website code or shared in chat.
- The enquiry-form warning described above is a spam/insertion concern, not permission for visitors to view other customers' enquiries.
- No card number or security code is saved by this site because a payment provider is not connected.

## 10. Quick troubleshooting

| What you see | What to do |
| --- | --- |
| `/admin` says there is no admin access | Sign in with one of the two admin accounts; if the role was just changed, sign out and back in. |
| A new order is not in the Admin Panel | Refresh `/admin`; check `orders` in **View Backend**, newest `created_at` first. |
| A lead is missing | Check the form confirmation, then `/admin` → **Leads / Enquiries** and `enquiries` in **View Backend**. No email alert is sent. |
| A product should not appear publicly | Set it inactive under `/admin` → **Products & Stock**. |
| A price differs by package size | Variant differences are catalogue values; only the product's base price is changed in the Admin Panel. |
| An order says `placed` | That is an order/fulfilment status, not proof of payment. Payments are not connected. |
| A website edit is visible only in preview | Choose **Publish → Publish changes** when ready to put it on the live site. |

## 11. Not currently included

- Payment processing or payment verification.
- Automatic order, enquiry, or newsletter emails/SMS.
- Separate variant-level inventory and prices.
- A detailed order page inside the Admin Panel; use **View Backend** to inspect full addresses and line items.
- Invoice PDFs, saved discount codes, and courier tracking integration.
