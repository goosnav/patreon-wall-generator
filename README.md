# Patreon wall generator

On an Apple Silicon Mac, double click **Open Patreon Cards.command**. You can also open `index.html` directly in your browser and choose a Patreon members CSV. The preview and credit fields update together. The file runs offline.

**Current monthly pledge** ranks active supporters by pledge amount. Annual pledges are divided by twelve. Members of a named tier share one heading even when they pay different amounts. The highest monthly pledge in each tier determines tier order. Lifetime payments break ties between members. Former and free members appear in the general thanks. An unnamed paid tier appears as “Patrons.”

**Lifetime paid** gives the largest credit to the people who have paid the most over time, including former patrons. Ties share the top credit. The other contributors appear in descending payment order.

Choose Comic, Print queue, or Solitaire. Under Comic, choose from 14 Goosnav strips, panels, and drawings or use **Replace image** for your own artwork. Change names or copy in the editor, then select **Download PNG**. Each PNG is 1080 × 1350. When the roster needs another page, use **Next** to preview and download it.

**Batch download** starts with all 16 designs selected, plus a custom image if loaded. Use **Clear selection** to pick a few, then **Download ZIP**. Every page of each selected design is included. Choose a new CSV to update the names and reuse the same selection in this session. General thanks use three columns through 45 names and four smaller columns for longer lists.

**Save editable HTML** keeps the artwork, displayed names, tier headings, and design settings together. To recalculate a saved file under a different ranking, select the original CSV again. The editor keeps imported payment values in browser memory only.

The importer requires Name and the amount column used by the selected ranking. Tier, status, currency, billing frequency, user ID, and lifetime amount for breaking ties are used when available. Without status, positive pledges count as current. Without frequency, pledges are treated as monthly. Blank amounts count as zero. Mixed currencies, unclear billing frequencies, conflicting member IDs, and malformed CSV produce a message and preserve the existing design.

## Source

Edit the files in `src` or replace artwork in `assets`. Run `python3 build.py` to rebuild the portable HTML, and `node --test tests/import.test.js` to check the importer. The `cards` folder contains a finished PNG for each design and comic preset.

The offline ZIP writer is the browser build of fflate 0.8.3 in `vendor/fflate.js`. Its MIT license is included in the editor and Mac package.


## Packaging and static hosting

The top level command and Finder app open the same editor at http://127.0.0.1:47382. The launcher serves only the frozen HTML and a readiness marker. Closing Terminal stops a command launch. The launcher does not store CSV files or edit history.

Run `python3 build.py && python3 package.py` to create the macOS archive in `release`. The native executable is built with Go 1.27.1 on Apple Silicon using `CGO_ENABLED=0 go build -trimpath -ldflags='-s -w' -o 'Patreon Cards.app/Contents/MacOS/PatreonCards' launcher/main.go`, followed by `codesign --force --sign - 'Patreon Cards.app'`.

For Cloudflare Pages, use `python3 build.py` as the build command and `dist` as the output directory. Preview with `npx --yes wrangler@4.169.0 pages dev dist`. To publish to an authorized Pages project, run `npx --yes wrangler@4.169.0 pages deploy dist --project-name YOUR_PROJECT`. The packaged HTML and the hosted build are byte identical.
