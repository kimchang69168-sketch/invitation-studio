# Invitation Studio

Open this folder in VS Code. For a fresh clone, follow **Build locally** below. The private editor and publishing credentials are excluded from the repository.

## Editing a wedding invitation

1. Open the working editor and select **Edit → Letter**. Select **Cover**, **Letter**, **Map**, or **Theme**. The preview follows the selected page. Use the phone and desktop icons to change its size.
2. Choose Khmer or English to edit each language. The calendar time, map picture, Google Maps destination and website theme apply to both languages. Clear a date or venue override to use the suggested wording again.
3. Use **Map → Choose map picture** to select a JPG, PNG or WebP. The map can also show the built-in drawing or be hidden. Paste the venue URL into **Google Maps link** and use **Test Google Maps link**. Clearing the link hides the directions button.
4. Use **Theme** for website colors, fonts, backgrounds and buttons. The **Design** tab controls the printed poster. Use **Save a copy** to download a private editable backup.
5. After changing pictures, select **Publish as New Website** before generating links under **Guests**. Share the new links with guests who need the updated version. Old links keep their earlier wedding details. The **Export → Guest website** download also includes the images and works offline.

## Find the code

| What to change | Files |
| --- | --- |
| Editor layout and poster drawing | `studio.html`, `studio.js` |
| Letter fields, images and live preview | `letter-editor.js`, `letter-editor.css` |
| Website themes and map display | `decorate.js`, `theme.css` |
| Offline invitation navigation | `guest-page.js` |
| Excel import and batch downloads | `batch.js` |
| Guest links and publication controls | `links.js`, `publish-ui.js`, `share-fields.js` |
| Invitation wording, layout and artwork | `web.js`, `webbase.cjs`, `original/` |
| Gold guest box and single-line sizing | `guest-site.css`, `fit-guest.js` |
| Guest pages and publishing service | `receiver.js`, `publish-api.js` |

## Build locally

Run these commands from this folder with Node.js 22 or newer. No dependency installation is needed for the build.

```sh
node public.cjs
node build-publisher.cjs
node assemble.cjs
```

Open `studio-next.html` in a browser to see the rebuilt editor. These commands generate files locally and do not deploy anything. The `site/` folder also holds two cover images needed by the editor, so keep those files when rebuilding. The `publisher/` folder contains the generated Vercel app. Its API uses a connected private Vercel Blob store.

## Publishing access

The first build creates a local key if none is present. A new key cannot publish to the existing live service. Continue using the original private editor for live publishing. Deploying a publisher built with a new key would prevent the old editor from publishing.

Keep all editor copies and key files out of public hosting and source control. The generated guest links use the existing website addresses. Editing this source copy leaves previously published invitations unchanged.
