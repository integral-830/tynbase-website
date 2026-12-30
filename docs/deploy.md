# CI and deployment

One workflow, `.github/workflows/ci.yml`, runs on every push to `main` and on every pull request.

- **test** installs with `npm ci`, runs `npm test` and keeps the built `dist/` as the artifact `site`.
- **deploy** runs only for a push to `main`, after the tests pass, and only when the repository variable `DEPLOY_SITE` is `yes`. It takes the tested artifact, not a new build.

The site is served from the public repository `integral-830/integral-830.github.io`, which holds only finished pages. `deploy/publish.sh` replaces its `tynbase/` folder, writes `.nojekyll`, the 404 page and a start page that forwards to `/tynbase/`, and keeps everything else. A commit is made only when something changed.

## Setting it up

1. Create `integral-830/integral-830.github.io`, public, with a first commit on `main` (a README is enough). GitHub publishes a repository of this name from the root of `main`; check this under Settings, Pages.
2. Make a key pair: `ssh-keygen -t ed25519 -N "" -C site-deploy -f site-deploy`.
3. In that repository: Settings, Deploy keys, add `site-deploy.pub` with **Allow write access**.
4. In this repository: Settings, Secrets and variables, Actions. Add the secret `SITE_DEPLOY_KEY` with the whole of `site-deploy`, then delete both key files.
5. In the same place, under Variables, add `DEPLOY_SITE` with the value `yes`.
6. First deployment: Actions, CI, open the latest run on `main` and re-run all jobs, or push a commit.

To stop publishing, delete the variable. The pages already published stay until they are removed from the other repository.

The address is set in `address.mjs`. A domain of our own needs that line and another way of publishing: `deploy/publish.sh` refuses an address without a folder.
