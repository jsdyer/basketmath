# Basket Math

A private browser calculator for comparing grocery pack sizes and promotions for the amount you need. [Open Basket Math](https://coolcode.ca/basketmath/).

<!-- coolcode:guide -->
Is a second grocery stop worth it? Bring prices from two local flyers. Enter each item’s required quantity and both stores’ pack sizes in the same unit. For a three-for-$4.50 special, enter 3 packs and $4.50 total. The planner buys complete deals and compares both single-store totals with a split list including your extra trip and optional time. Check price-match rules directly with the store. Copy or print the grouped checklist before leaving. This list stays separate from receipt history.

For a quick shelf comparison, enter two or three prices and sizes to find the cost per 100 g, litre or sheet. Use the grocery deal planner when a promotion or required quantity affects the checkout total. Basket Math calculates whole packs, checkout cost, unit price and extra quantity, including complete-bundle offers, qualifying per-pack prices and buy-X-get-Y-free deals. Set “Will I finish it?” to compare the cost of what you can use. With a 500 g target, $6 for a twin pack ties $4 for 500 g on unit value once you use 750 g. Enter coupon and tax assumptions explicitly; save or export only when you choose. The starting prices are invented examples, not live store prices.
You can also transcribe actual receipts into a private dated price/package ledger, compare compatible unit prices over time, and export/import the same history in Basket Math or Label Compare. History is saved only on request. Compare laundry detergents by the dose per wash, or pet food by the grams you already feed per day. Each comparison shows cost per use, the whole-package checkout total and what remains.
Bring a dated package average from Price Atlas, optionally with your own offer. At $6.49 for 400 g, reaching 500 g takes two packs and costs $12.98 before any deal. Choose a bundle in option 2 to check its effect.

From the RecipeMath shopping list, confirm that a pack has the same edible weight basis. For 1,200 g the example compares three 500 g packs at $3.90 each ($11.70 with 300 g left) with three 400 g packs on a buy-two-get-one-free deal ($6 with none left). Replace both example offers with your own.
Compare the earliest and latest matching receipts in Price Atlas to separate a price change from a package change.
<!-- /coolcode:guide -->

From a Price Atlas shelf guide or flyer comparison, use either transfer button. Only the send-offer button includes personal inputs. Basket Math reads the one-use tab entry `coolcode:basketmath:priceatlas:v1` on arrival at `/basketmath/#priceatlas`, removes it and checks the schema, two-minute age limit, units and arithmetic in `web/priceatlas.mjs`. No comparison values enter the address. The monthly benchmark sets the starting target and first option. The second option is blank unless you included an offer. Reload to return to examples. Saved comparisons and receipt history remain separate. Keep changes to this format in sync with Price Atlas’s `web/flyer.mjs`.

[Quick unit price comparison](https://coolcode.ca/basketmath/unit-price.html) handles different weight or volume units for the same item and whole sheet counts. Enter the total shelf price for each package. Equal rates share the win. The quick calculator keeps figures only in this tab.

## Use it

1. Enter how much you need, such as 1 kg, 3 L or 12 items. Weight, volume and item counts remain separate; no density is invented.
2. Add any number of alternatives (up to 100 per comparison), with their regular retail-pack price. For a six-pack of 355 mL cans, enter **6 inner units**, **355 content**, **mL**. The entered price is for the entire six-pack.
3. Select a promotion and enter its terms, if any. Add an eligible coupon if it can be combined with that offer.
4. Compare checkout cost, unit price and extra quantity. The same comparison can have different winners for lowest cash outlay and lowest unit price.
5. Optionally enter a use limit in the target unit. It must cover at least the target. The usable rate divides the actual checkout by the lesser of the limit and the purchased quantity. Break-even uses the highest of the thresholds against lower checkouts, each calculated as this total times their purchased quantity divided by their total. A free alternative cannot be matched by a paid one. Leave the limit blank for full-purchase rates.
6. Save locally or export a JSON file to return to the comparison. Saving is explicit, not automatic. Importing a file does not overwrite the saved browser copy until you select Save.

The initial example is a fictional 500 g bag at $3.49 versus a 750 g bag at $4.49, with a two-for-$8 offer. For a 1 kg target, the smaller bags cost less at checkout; the larger bags cost less per 100 g but require buying 1.5 kg. Replace every example price with your own.

## Comparing household products

[Laundry detergent cost per load](https://coolcode.ca/basketmath/laundry-cost-per-load.html) accepts liquids, powders, pods and sheets. Enter a package quantity and the amount you use for the same wash in each option. [Pet food cost per day](https://coolcode.ca/basketmath/pet-food-cost-per-day.html) accepts bag sizes in grams, kilograms, pounds or weight ounces and your daily quantity in grams. The amounts and prices shown at first are illustrative. Enter comparable checkout prices for both alternatives. All calculations run locally; these two forms keep edits in tab memory.

Cost per use is the price of the fraction of a package consumed in a wash or day. Checkout uses the smallest number of whole packages covering the target. Remaining usable product carries forward between packages. Change the two named comparison examples, explanations and allowed units in `web/household-examples.json`; rebuild with `python3 scripts/build.py`. Their stable use-case routes are also listed in the hub catalogue and sitemap.

## Exact rules and limitations

- **Regular price:** each retail pack costs the entered price.
- **X packs for a total:** every complete group gets the entered total; remaining packs use the regular price. This is not the same rule as a discounted per-pack price that requires a minimum purchase.
- **Each when buying X or more:** every pack gets the qualifying per-pack price once the total pack count reaches the threshold.
- **Buy X, get Y free:** each complete group has X paid and Y free packs. Incomplete groups charge for up to X packs. All packs must be the same size and regular price. Mixed products, cheapest-item-free deals and store-specific discount allocation are not supported.
- **Extra packs:** an enabled option tries the next complete bundle or qualifying threshold when it lowers the checkout total. An independent option includes additional BOGO free packs at the same total (enabled initially). The result labels what to take, free packs and surplus. Turning it off shows the available free extras without including them in unit-price ranking.
- **Per-pack coupon:** applies to each paid pack, excluding free BOGO packs. A coupon cannot exceed that pack's price. Complete bundles cap their combined coupons at the bundle total; leftover packs are capped independently, so unused coupon value does not transfer. A qualifying per-pack promotion caps coupons at that qualifying price.
- **Purchase coupon:** applied once to this alternative's purchase, up to the promotion subtotal. The app does not infer minimum spend, store limits, membership requirements or whether stacking is permitted. It does not compare mixed baskets from multiple stores.
- **Tax:** you enter one rate and choose a basis before or after coupons. It is rounded half-up once on the alternative's total. This is an estimate, not a determination of taxable products or legally payable tax. Actual receipts can differ through tax allocation, store rounding, deposits, fees and coupon treatment. The default is 0%; no province is assumed.
- **Money:** exact integer cents and rational arithmetic avoid binary floating-point drift. Prices and dollar coupons allow at most two decimals. Tax rates allow three decimals. Quantities allow six decimals. Counts must be positive whole numbers. Need and package quantities must be positive; a zero price is allowed.
- **Units:** kg/g and mL/L conversions are exact. Weight ounces and pounds use exact avoirdupois definitions. `oz` means weight, never fluid ounces. Item counts cannot be fractional. Unit prices include the selected coupon and tax assumptions, divided by the total purchased quantity; they display to four decimal places and compare using the unrounded values.
- **Limits:** at most 1,000,000 retail packs in a calculation; at most 1,000 packs per entered promotion count; imported JSON limited to 500 KiB. These are practical processing limits, not limits derived from the starter examples.
- **Extra is not automatically waste:** consider shelf life, freezer space and how much you will really use. No unsupported freshness or quality comparison is inferred from a price.

All amounts use one currency consistently. The dollar symbol is a display convention; there is no exchange-rate conversion. Each option compares an alternative purchase sufficient for the target, not a combined cart containing every option.

## Privacy

The calculator makes no price lookup or upload. Inputs stay in page memory unless you select **Save on this device** or export a file. Local storage is namespaced as `coolcode:basketmath:comparison`. **Load saved** is explicit; page load does not automatically open private saved inputs. **Forget saved** removes the saved copy without clearing the current page. Browser storage can be cleared by the browser, so export a file for a portable backup.

The standard CoolCode page counter can record the public tool ID; it does not receive prices, names, quantities, promotions or uploaded files. The issue-report link also contains only the tool ID. There are no third-party fonts or calculation libraries. Labels and imported strings are rendered as text, not HTML.

## Expand or customize

Edit the fictional list and default travel inputs in `web/second-stop.json`. Add one entry per product with a name, required amount (`need`), a supported `unit` from `web/model.mjs` and offers `a` and `b`. Each offer contains `size` per pack, whole `packs` per deal and the total `price` in CAD. The offline builder embeds this example into `second-grocery-stop.html`. Run the test and publish steps below after editing. The two-store planner has no flyer feed or automatic refresh.

Each line goes entirely to one store and rounds up to full deals. Each single store is assumed equally convenient. The break-even amount is the cheaper whole-store checkout less the item-by-item minimum. Add the extra trip and the optional time cost (minutes × hourly value / 60, rounded to cents) only to the split shop. A tie favours the cheaper single store. Enter prices inclusive of applicable taxes and fees. Copy and print use the selected list. Entries are never written to browser storage or included in URLs.

RecipeMath opens a new tab at `/basketmath/#recipe=1200&unit=g`. Only a positive weight (up to six decimal places) and g, kg, oz or lb appear in the URL fragment. Browser history may contain that link. The server receives no fragment. The app clears it immediately, leaves saved comparisons alone and resets on reload. Keep `recipeTarget` in `web/model.mjs` aligned with RecipeMath’s `web/shopping.mjs`. Edit the example offers in `web/use-case.json` to change both the deal example and this handoff. Update the corresponding text and tests, rebuild with `python3 scripts/build.py`, run the tests below and publish through main. No external refresh is needed.

Visitors can add alternatives with **Add an option**, change every price/quantity/promotion field and export/reopen comparisons. No fixed store or product list exists. JSON uses schema version `1`, `goal` for settings and `options` for rows; import validates allowed fields, count and size before replacing the current inputs. Incomplete drafts may be saved and restored, but are visibly excluded from results until valid.

For source changes, units and calculation rules are in `web/model.mjs`; input controls are in `web/app.mjs`, layout in `web/index.html` and styling in `web/style.css`. Add an exact rational unit factor and keep its dimension (`mass`, `volume`, `count`) accurate. Add arithmetic regression cases for any new promotion type, including partial groups, coupons and thresholds. Do not silently change saved version-1 semantics; introduce a new schema/migration when needed. Tests include an additional option beyond the two demonstration rows.

## Build and publish

No runtime dependencies or data/API registrations are required. This is a local-input tool, so there is **no scheduled collector**, freshness probe or inactivity guard. The central operations registry should explicitly record an empty workflow list; no independent watchdog target is appropriate.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m http.server 8000 --directory dist
```

Open `http://127.0.0.1:8000/`. The offline builder validates metadata and the guide excerpt, emits canonical/Open Graph/WebApplication metadata, and publishes only `web/`. It does not copy tests, configuration secrets or the repository into the site. `dist/` is generated and ignored.

Browser verification (test dependency only):

```sh
python3 -m pip install -r tests/browser-requirements.txt
CHROMIUM_PATH=/path/to/chromium python3 tests/browser_smoke.py
```

GitHub Actions uses Ubuntu 24.04's Google Chrome, checks arithmetic/build/browser flows for pushes and PRs, and publishes successful `main` builds to GitHub Pages. PRs do not deploy. `workflow_dispatch` permits a manual rebuild, but does not claim to update source prices.

Follow the central [tool lifecycle](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tool-lifecycle.md) for catalogue/README, repository accounting, generated Worker IDs, schedule inventory and sitemap. The generated Worker registration is independent of whether this app has a public collector. Shared issue reports and visitor counts need its ID registered in the deployed Worker.

MIT licensed. Part of [CoolCode](https://coolcode.ca/).

## Receipt-backed price and package history

Use the new history form to transcribe actual purchase records: comparison group, optional barcode, date, store, package quantity, purchased pack count, total paid, tax basis and optional evidence/promotion reference. Confirm the entry came from an actual receipt. No receipt images or personal payment data are uploaded. The tool normalizes compatible mass/volume/count units and compares the earliest/latest observations within the same group and tax basis. Smaller packages are labelled as recorded observations, not proof of a manufacturer-wide change; flavours, formats, stores and promotions can differ. Zero-price records do not produce misleading percentage increases.

History is retained only on explicit Save, using `coolcode:basketmath:receipt-history:v1`. Load, remove, clear, export and import are separate actions; removal from the current session does not overwrite stored history until saved. The JSON schema `coolcode-receipt-history-v1` is interoperable between Basket Math and Label Compare, validates up to 5,000 records and merges by record ID. This local history requires no API, key, schedule or Worker change.

## Ready-to-use examples

[Is Buy Two, Get One Free the Better Grocery Deal?](https://coolcode.ca/basketmath/buy-two-get-one-free.html) opens this scenario in the same tool. Compare a 500 g pack for $3.90 with a 400 g pack for $3 on a buy-two-get-one-free offer. The example calls for 1.2 kg. Check both the amount paid at checkout and the amount left over, then change the prices on the shelf.

The [egg carton calculator](https://coolcode.ca/basketmath/compare-egg-carton-prices.html) compares 12- and 18-packs at illustrative shelf prices. Change the number of eggs needed to see the checkout cost and spare eggs for each size. The [worked guide](https://coolcode.ca/field-notes/comparing-egg-carton-prices/) includes a published Canadian price and a break-even calculation.

### Keeping purchases separate

The saved list uses the explicit key `coolcode:basketmath:receipt-history:v1`. Early releases shared `coolcode:undefined:receipt-history:v1` across two tools. No older purchases are loaded on startup or by Save, Load or Delete. Choose Recover older receipts to read that separate shared list into this session. Save only after reviewing entries. Neither recovery nor deletion of a per-tool list alters the shared copy. If another list already replaced it, an older export may still be available on your device.

Confirm variants with mismatched barcodes before comparing them. The optional [Price Atlas comparison](https://coolcode.ca/priceatlas/shrinkflation/) uses a one-time tab handoff of two records, limited to dates, comparison group, barcode, size, unit, pack count, CAD total, tax basis and confirmation. It excludes store, evidence notes and IDs. The receiver removes the tab payload when opened and rejects transfers older than two minutes. Use Export history JSON before navigating away to keep unsaved data. No server, schedule or API change is required.
