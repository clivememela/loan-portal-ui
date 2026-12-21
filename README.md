# Loan Portal UI

Run `npm ci` to install the locked dependencies and `npm start` to serve the Angular application at http://localhost:4200.

## API configuration

Authentication, loans and notifications use `API_BASE_URL` from `src/app/core/api-url.ts`. The default is `http://localhost:8080/api`. For another backend, add a provider to the `providers` array in `src/app/app.config.ts` before building. Import the token from `./core/api-url` and omit the trailing slash.

```ts
{ provide: API_BASE_URL, useValue: 'https://example.com/api' }
```

## Customer document resubmission

For applications in `DOCS_REQUIRED`, the customer chooses supporting files first, then enters remarks for the banker. Remarks are required: **Upload Documents & Submit** stays disabled until non-empty remarks are entered, and the remarks field is disabled while the upload is in progress. The remarks are sent as the `remarks` form field on `POST /api/loans/{id}/resubmit-documents` and appear in the banker's audit trail.

For active applications (`SUBMITTED` or `UNDER_REVIEW`), customers can also add a follow-up remark from the dashboard. That posts to `POST /api/loans/{id}/remarks`, records an audit entry, and notifies the assigned banker. The dashboard also labels the banker's note as **Last Banker Remarks**.

## Development checks

- `npm run check` checks formatting, runs unit tests with coverage and builds the app.
- `npm run coverage` runs the suite once and writes an HTML report under `coverage/`. The run fails if global coverage for statements, branches, functions or lines falls below 80% across `src/app`.
- `npm run format` formats source files.
- `npm test` runs unit tests in watch mode.
- `npm run build` creates the production build in `dist/`.

## Backend

[Backend README](../../IdeaProjects/loan-application-backend/README.md)
