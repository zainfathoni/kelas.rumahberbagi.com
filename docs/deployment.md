# Deployment

This project uses [Kamal 2.0](https://kamal-deploy.org/) for production
deployment.

## Overview

| Environment | URL                                      | Branch    | Config                      |
| ----------- | ---------------------------------------- | --------- | --------------------------- |
| Production  | <https://kelas.rumahberbagi.com>         | `main`    | `config/deploy.yml`         |
| Staging     | <https://staging.kelas.rumahberbagi.com> | `staging` | `config/deploy.staging.yml` |

- **VPS**: 103.235.75.227 (Jetorbit)
- **Container Registry**: GitHub Container Registry (ghcr.io)
- **SSL**: Managed by kamal-proxy (Let's Encrypt)

## CI/CD Pipeline

Deployment is automated via GitHub Actions:

1. Push to `main` branch triggers the deploy workflow
2. All tests must pass (lint, type-check, unit tests, E2E tests)
3. Docker image is built with layer caching
4. Image is pushed to GitHub Container Registry
5. Kamal deploys to production VPS

## Required GitHub Secrets

Configure secrets in `Settings > Secrets and variables > Actions`.

### Repository Secrets (shared across environments)

| Secret                | Description                                  |
| --------------------- | -------------------------------------------- |
| `SSH_DEPLOY_KEY`      | SSH private key for accessing the VPS        |
| `MAILGUN_SENDING_KEY` | Mailgun API key for sending emails           |
| `MAILGUN_DOMAIN`      | Mailgun domain (e.g., `mg.rumahberbagi.com`) |

### Environment Secrets (per environment)

Create two environments: `production` and `staging` in
`Settings > Environments`. Add these secrets to each:

| Secret              | Description                            |
| ------------------- | -------------------------------------- |
| `SESSION_SECRET`    | Session encryption secret              |
| `MAGIC_LINK_SECRET` | Magic link email authentication secret |

**Note:** Use different values for each environment to isolate auth tokens.

### SSH Deploy Key

The key exists only in the GitHub secret `SSH_DEPLOY_KEY`; there is no local
copy. To replace it, run `rotate-deploy-key kelas` from the `nix-home`
repository, then run the **Check deploy login** workflow, then run
`rotate-deploy-key kelas --finish`.

The workflows trust only the server keys in `.github/known_hosts`. If the VPS
gets new host keys, a deploy stops at the SSH login. Read the new keys through a
connection that you already trust, then update that file.

### GitHub Container Registry Access

The deploy workflows use the `GITHUB_TOKEN` that GitHub creates for each run, so
no registry secret is needed. The `kelas.rumahberbagi.com` package must give
this repository the **Write** role in
`Package settings > Manage Actions access`.

Manual deployment from a local machine still needs a Personal Access Token. See
`.kamal/secrets.example`.

## Manual Deployment

Deploy manually from your local machine:

```bash
# Set up secrets in .kamal/secrets (see .kamal/secrets.example)
kamal deploy
```

## Configuration Files

- `config/deploy.yml` - Kamal deployment configuration
- `.github/workflows/deploy.yml` - CI/CD workflow
- `Dockerfile` - Multi-stage Docker build

## Rollback

To rollback to a previous version:

```bash
kamal rollback <version>
```

## Logs

View application logs:

```bash
kamal app logs
```

## Database Backups

See [backup-setup.md](backup-setup.md) for database backup configuration.

## Staging Environment

### Staging Deployment

Staging deploys automatically when CI passes on the `staging` branch:

```bash
# Create staging branch from main
git checkout main
git pull
git checkout -b staging
git push -u origin staging
```

### Staging Kamal Commands

```bash
# Deploy to staging
kamal deploy -c config/deploy.staging.yml

# View staging logs
kamal app logs -c config/deploy.staging.yml

# Rollback staging
kamal rollback <version> -c config/deploy.staging.yml

# SSH to staging container
kamal app exec -c config/deploy.staging.yml -i bash
```

### Database Sync (Production → Staging)

To refresh staging with production data:

```bash
ssh root@103.235.75.227 /usr/local/bin/sync-staging-db.sh
```

This script:

1. Stops the staging container
2. Backs up current staging database
3. Copies production database to staging
4. Restarts the staging container

### Staging Backups

Staging database is backed up daily at 4 AM (1 hour after production) with 7-day
retention. Backups are stored in `/var/backups/kelas-staging-db/`.
