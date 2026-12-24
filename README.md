# Printerinneed storefront

A responsive, static storefront for Printerinneed. It includes a searchable print catalog, quantity controls, a quote list saved in the visitor’s browser, and enquiry drafts for email and WhatsApp.

## Preview locally

Open `index.html` in a browser, or run a local static server from this folder:

```sh
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Publish with GitHub Pages

1. Create an empty GitHub repository.
2. Connect this folder and push the `main` branch:

   ```sh
   git remote add origin https://github.com/ACCOUNT/REPOSITORY.git
   git push -u origin main
   ```

3. In the repository, open **Settings → Pages** and set the source to **GitHub Actions**.
4. The workflow in `.github/workflows/pages.yml` publishes the site after a push to `main`.

Replace `ACCOUNT/REPOSITORY` with the repository path GitHub gives you. Add a canonical URL and sitemap after the final Pages URL or custom domain is known.

## Product catalog

The public catalog is stored in the Firestore `products` collection. Product names, categories, category order, product order, minimum quantity, unit, retail rate, and active status are editable in the signed-in owner panel. Leave the retail rate blank to show “Ask for rate”. The first owner opening the panel seeds the seven Visiting Cards examples from the project notes if the catalog is empty. Product art and icons are not used in the catalog.

Before using order quotes, enter confirmed retail and wholesale rates. Rates are entered per minimum quantity; the customer quantity field multiplies that minimum order.

## Before launch

- Confirm the business WhatsApp number in `app.js` before launch. The current number is formatted with India’s `+91` country code.
- Add the final public URL, canonical link, sitemap, and a branded social preview image once the domain is set.

The email and WhatsApp actions open drafts for the customer to send. The quote list is stored only in the visitor’s browser. This site does not process payments.

## Retail and wholesale account setup

The Firebase project `printerinneed-store` is registered for this site. Its default Firestore database is in `asia-south2` (Delhi), with deletion protection enabled. Firebase Authentication uses email/password, and Firestore keeps the shared wholesale price list separate from public retail prices.

1. Deploy auth settings and Firestore rules with `npx firebase-tools deploy --only auth,firestore:rules --project printerinneed-store`. The Firestore rules include public product reads and owner-only catalog changes.
2. In Firebase Authentication settings, add `gaurav4080.github.io` to Authorized domains.
3. Register the first owner account on the site. In Firebase Console → Authentication → Users, copy that account’s UID. In Firestore, create an `admins` document with that UID as its ID. This first owner record must be created in the Firebase Console.
4. Sign in with the first owner account. Use the admin panel to assign retail/wholesale customer types and manage the shared wholesale rates. Other owners must register first, then an existing owner can grant them owner access in the admin panel.

Only `customerType: "retail"` can be created through public registration. Firestore rules prevent a customer from changing their own type and allow only approved wholesale accounts or admins to read the wholesale rate collection. Owner access is stored in Firestore and is not listed in public site code.
