# Sorevi Scale client portal

An interactive design prototype for Alder Homes, a fictional remodeling client. The dashboard connects performance trends, live Meta ads, campaign results and pipeline stages. The app uses React, TypeScript and Vite.

## Explore the design

- Filter Overview and Reports by campaign. The selected campaign carries through to report exports and the dashboard pipeline links.
- Open Live ads for placements and campaign results, or switch to Needs review for drafts. Select column headings to sort the campaign list.
- Choose a metric on Overview to change the performance chart. Use the arrow keys or pointer to inspect daily values. Toggle Previous period to compare trends.
- Choose a reporting window of 7, 14, 30 or 90 days. Each window ends on December 15, 2026. The comparison covers the preceding window of equal length.
- Open a campaign to see its creative and pipeline. The pipeline counts leads who reached each stage, including those who progressed farther.
- In Creatives, open Meet Your Designer to review video, add timestamped feedback, request changes or approve. The Bath Transformation shows a two-image carousel.
- Reports supports CSV downloads and the browser print dialog for PDF output. Open Slack links to the Slack web app.
- Use Settings to reset the local demo state.

## Local development

Use Node.js 24 and npm. Run `npm ci`, then `npm run dev`. The site uses hash navigation, so any static host serving the Vite output can handle deep links.

| Command | Result |
| --- | --- |
| `npm run build` | Type-check and build the production site in `dist/` |
| `npm test` | Verify totals, day ranges, pipeline counts and CSVs |
| `npm run design` | Generate a self-contained HTML file at `preview/Sorevi-Portal.html` |
| `npm run test:ui` | Exercise the HTML file in an isolated Chrome browser using Playwright. Requires Chrome and a generated preview. Set `PORTAL_URL` to test a deployed demo instead. |

## Data boundaries

All people, performance numbers, notification events and sync times are simulated. The example uses Sorevi Scale branding and remodeling concept media. No account credentials are required. Review decisions, messages, the display name and default date range are stored only in this browser. No ad or message is published by the portal.

The current design is public. Before introducing real data, implement sign-in and client-level authorization on the server, connect Meta and the CRM using server-side credentials, and add shared versioned creative storage with review history. The sample data and aggregation logic are in `src/data.ts`.
