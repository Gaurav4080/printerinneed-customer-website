# Printerinneed storefront

A responsive, static storefront preview for Printerinneed. It includes a searchable print catalog, quantity controls, and a quote summary that drafts an enquiry in the visitor’s email app.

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
- Replace the sample email address in `index.html` and `app.js` with the monitored business address.
- Add the final public URL, canonical link, sitemap, and a branded social preview image once the domain is set.

The quote form opens an email draft. It does not submit or store orders, accept payments, or authenticate customers.
