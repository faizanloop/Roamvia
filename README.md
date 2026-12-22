# Roamvia

A Next.js App Router travel planner for trips from Pakistan. It includes a separate single-file edition for exhibitions and classrooms.

## Show it in a minute

Open **Roamvia-Backup.html** (or the local build named **Roamvia-Offline.html**) in Chrome or Edge. Use a browser instead of a file preview. The desktop full-screen shortcut is F11.

1. Pick Islamabad and Dubai. Change the dates and choose **Search flights** to see the airport codes and great-circle distance.
2. Change the destination or swap the airports. Save the search using the bookmark.
3. Open **Skardu** under Popular destinations. Compare the estimate for one guest with three guests and open **Prepare a quote request**.
4. Download the request and itinerary as text. You can also choose a recipient in WhatsApp or email. Nothing is sent automatically.

Try **Lahore, Pakistan**, **London UK**, **Dubai DXB** or **اسلام آباد** in either flight field. Select an airport with the arrow keys and Enter, or click a suggestion. The full airport list contains 4,009 entries. Search by metro code (NYC, LON, PAR, TYO, CHI, WAS, YTO or MIL) and select a specific airport for the route. Airline names and codes can be combined in either order.

The images, fonts, airport directory, calendar, distance calculation and budget tools work locally. Opening an airline, fare provider or messaging service needs internet access. Saved items use local browser storage, which can be restricted for local files and private windows.

## Run the source

Use Node.js 22 or 24 and npm. Install in the extracted project directory.

```sh
npm ci
npm run dev
```

Open [localhost on port 3000](http://localhost:3000). The development script accepts standard Next.js options. Run the following commands separately for verification and delivery.

```sh
npm test
npm run build
npm run offline
```

- **out/** contains the pre-rendered Next.js site for a web server at the domain root. The Next.js deployment uses responsive WebP files and loads the airport directory shortly after the first render or as soon as you start searching.
- **portable/Roamvia-Offline.html** combines the same React interface with locally embedded data and images for double-click use. A content security policy blocks network data requests in this edition.

## Customise the agency

- Edit **lib/data.mjs** for the destinations, itineraries, estimated land budgets, reference currency factors and airline links. The agency configuration accepts an optional public WhatsApp number in international digits and an optional public email address. With empty values, visitors choose the recipient.
- **lib/search.mjs** handles date validation, provider URLs, search filters, quote text and approximate distances. Airport coordinates use decimal degrees. Great-circle distances use an Earth radius of 6,371 km.
- **public/airports.json** holds the airport directory. Each IATA code maps to city, country, airport name, latitude and longitude. **lib/featured.json** contains the first-view subset.
- **app/globals.css** holds the presentation, focus styles and responsive rules. **components/** contains the navigation, carousel, calendars, request forms and saved trips.

## Booking scope

This is an independent planning and referral site. It links to KAYAK, Google Flights, Booking.com and airline sites. Review filters again on the provider’s site, since it can change or ignore parameters. No airline partnership, confirmed price or ticket is implied. The app has no payment processor, reservation database or ticket issuance service. Set approved catalogue prices and business contact details before offering trips commercially. Never put API secrets in the static client.

See [credits and data sources](CREDITS.md) for photo links, fonts and data provenance.

