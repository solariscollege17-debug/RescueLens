# Supabase setup and demo flow

## What the app is for

This is a **historical flood-incident analysis and coordination prototype**. It turns a public incident brief plus optional image evidence into a structured, human-reviewable incident record. The intended flow is:

1. Review the dated reports and incident-area map.
2. Filter priorities, inspect nearby-place results if configured, and note unverified access/route limitations.
3. Optionally submit a JPEG/PNG/WebP image to Gemini for conservative visual observations. This does not geolocate the detections.
4. Save the structured brief to Supabase (metadata/observations only) and export GeoJSON/CSV.

It is not a live warning, emergency dispatch, operational routing, or verified object-geolocation system.

## Create the Supabase database

1. Create a project in the Supabase Dashboard.
2. Open **SQL Editor → New query**.
3. Copy `supabase/schema.sql` from this project and run it.
4. In the project **Connect** dialog, copy the **Project URL** and a `sb_publishable_...` key.
5. In RescueLens, open **Saved incident records**, enter those two values, then press **Load saved records** or **Save this incident**.

Do **not** enter a `sb_secret_...`, `service_role`, Postgres password, or database connection string into this browser app. The included public-demo RLS policy only exposes the fixed historical demo incident and permits inserting records constrained to that incident. It is not suitable for real users or private information; add Supabase Auth and user-scoped RLS before using this for anything sensitive.

Supabase's React quickstart uses `@supabase/supabase-js`, a project URL, and a publishable key; access from the browser is safe only when the underlying tables have the intended RLS grants/policies. See [React quickstart](https://supabase.com/docs/guides/getting-started/quickstarts/reactjs), [RLS guide](https://supabase.com/docs/guides/database/postgres/row-level-security), and [API key guide](https://supabase.com/docs/guides/getting-started/api-keys).
