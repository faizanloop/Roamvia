# Roamvia

A Next.js App Router travel planner for trips from Pakistan. It includes a separate single-file edition for exhibitions and classrooms.

## Show it in a minute

Open **Roamvia-Offline.html** in Chrome or Edge. Use a browser instead of a file preview. The desktop full-screen shortcut is F11.

1. Pick Islamabad and Dubai. Change the dates and choose **Search flights** to see the airport codes and great-circle distance.
2. Select **Explore route**, play the journey, switch to **Globe view**, then go back. Open **Create trip ticket**, enter a nickname and choose a seat preference. Save the ticket and download the PNG. From **My tickets**, use **Scan image** to select the PNG in the same browser. Remove the record after the demonstration.
3. Open **Skardu** under Popular destinations. Compare the estimate for one guest with three guests and open **Prepare a quote request**.
4. Download the request and itinerary as text. You can also choose a recipient in WhatsApp or email. Nothing is sent automatically.

Try **Lahore, Pakistan**, **London UK**, **Dubai DXB** or **اسلام آباد** in either flight field. Select an airport with the arrow keys and Enter, or click a suggestion. The full airport list contains 4,009 entries. Search by metro code (NYC, LON, PAR, TYO, CHI, WAS, YTO or MIL) and select a specific airport for the route. Airline names and codes can be combined in either order.

The images, fonts, airport directory, calendar, distance calculation and budget tools work locally. Opening an airline, fare provider or messaging service needs internet access. Saved items use local browser storage, which can be restricted for local files and private windows.

## How the ticket works

**My tickets** stores local trip plans, separate from bookmarked searches. One plan covers the group and the return date if applicable. The schematic cabin shows 36 seat preferences and supports up to nine travellers. It does not represent an airline’s aircraft or live availability.

- The QR contains only a local reference. The checker reads a PNG, JPEG or WebP on the device and looks for that reference in this browser’s current wallet. Compare the displayed details yourself. This is not proof of payment, identity or authenticity.
- Editing dates, airline, name or seats replaces the reference. Previous images and calendar entries do not update automatically. Removing a ticket deletes its entry in this browser only.
- Print or save PDF from the browser, download a PNG, or import the tentative all-day travel dates from the calendar file. Use a nickname on a shared device and remove personal downloads yourself.
- Use the same device, browser profile and file location throughout a demonstration. Local files and web domains have separate storage. In restricted storage mode, export the plan before closing the page.

The route explorer plots the shortest surface path between coordinates, with optional playback and a globe view. Actual routes and timing depend on the carrier. The online version loads map and QR scanning code when needed. The offline build embeds both.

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

