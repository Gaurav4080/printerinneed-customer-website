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

## Before launch

- Confirm the example product rates in `app.js` and update the preview-rate note in `index.html`.
- Confirm the business WhatsApp number in `app.js` before launch. The current number is formatted with India’s `+91` country code.
- Add the final public URL, canonical link, sitemap, and a branded social preview image once the domain is set.

The email and WhatsApp actions open drafts for the customer to send. The site does not submit or store orders on a server, accept payments, or authenticate customers. Quote items are stored only in the visitor’s browser.
