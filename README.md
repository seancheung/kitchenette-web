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
