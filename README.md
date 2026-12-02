# Kitchenette Web

A personal recipe library built with React, TypeScript, TanStack Router, Tailwind CSS and Floating UI. This directory is an independent repository.

## Local development

Use Node.js 22.12 or later. Start a Kitchenette API service, then run these commands from the root of this repository.

```sh
npm ci
npm run dev
```

Open the address printed by Vite. The development server proxies `/api` to `http://127.0.0.1:8080`. Set `API_PROXY_TARGET` before starting Vite if the API uses a different address.

```sh
npm run check
npm test
npm run build
```

Biome checks formatting and lint rules. The production build is in `dist/`. Serve these static files with SPA fallback for client routes and forward `/api/` to the server. Uploaded content is served from the API.

## Container

GitHub Actions builds the image for pull requests. Pushes publish to `ghcr.io/<owner>/<repository>:sha-<commit>` after checks pass. Pushes to `main` also update `latest`.

```sh
docker build -t kitchenette-web .
docker run --rm -p 127.0.0.1:8081:80 --network kitchenette -e API_UPSTREAM=http://kitchenette-server:8080 kitchenette-web
```

Use a Docker network shared with the API container. Set `API_UPSTREAM` to its reachable origin with no trailing slash. For an API running on the Docker Desktop host, use `http://host.docker.internal:8080`. Open `http://localhost:8081`.

## Using the library

Create a recipe with a title, optional notes, tags and time, then add ingredients and steps. Quantities may be numeric or descriptive. The serving multiplier applies to the original numeric quantities; text amounts are shown as entered. Attach a cover or step photos and videos. The API compresses PNG and JPEG uploads and stores media on disk.

Use Preferences to switch between English and Simplified Chinese, or system, light and dark appearance. Interface choices are saved on this device. Recipe content is displayed in the language in which it was entered.

The library initially shows the most recently updated recipes first. Use the sort control to order recipes by name, creation time, update time, cooking time or number of distinct ingredients, in either direction. Your browser remembers the selection across visits. The detail page displays creation and update times in your local time zone.

The library loads 24 recipes at a time. Scrolling near the end loads the next page. Changing the search, tag filter or sort starts a new list.

## Import, export and sharing

Open Preferences and select Import and export to download the whole library or import a Kitchenette ZIP. Each ZIP includes recipe JSON, cover photos and step images or videos. Attachment paths are relative to the ZIP, so it can be shared across servers. Importing the same file again adds another independently editable copy of every recipe.

On a recipe's detail page, open More actions to export that recipe alone or copy it as Markdown. Markdown includes the recipe text, original ingredient quantities and numbered steps. To share photos and videos with the recipe, export the ZIP.

## AI assistance

Open Preferences and select the AI service settings. Choose OpenAI-compatible or Anthropic-compatible, enter the service's API base URL and model ID, and supply an API key if the service requires one. The configuration is shared by clients of this Kitchenette server.

In a new recipe, paste recipe text to extract a draft. The editor can also organize a recipe you are writing. It can add missing ingredients, clarify instructions, and add, reorder, split or combine steps. Use the optional editing instructions to specify what to change or keep, such as separating preparation from cooking. The provider receives the recipe text and these instructions. Review the draft, go back to revise your instructions, or apply the result to the editor and save when ready.
