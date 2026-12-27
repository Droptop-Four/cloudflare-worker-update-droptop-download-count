# Cloudflare Worker Update Droptop Download Count

This Cloudflare Worker updates every day the number of times Droptop Four was downloaded.

It gets the number of downloads from the number of downloads of the assets of every release of Droptop Four from the [Droptop-Four/Droptop-Four](https://github.com/Droptop-Four/Droptop-Four) repo.

It also gets the number of downloads of the Supporter version using the Gumroad API.

Then it uploads the number of downloads in a MongoDB Atlas database using the MongoDB driver.

# Development

1. Install [`fnm`](https://github.com/schniz/fnm) and [`pnpm`](https://github.com/pnpm/pnpm) if you don't have them already
2. `fnm install` and `fnm use` to install and activate the Node.js version in `.node-version`
3. `pnpm install` to install all dependencies
4. Create `.dev.vars` for the secrets
5. `pnpm dev` to start the dev server
6. To simulate a cron trigger, use `curl "http://localhost:8787/__scheduled?cron=*+*+*+*+*"`.
