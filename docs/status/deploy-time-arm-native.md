# Deploy Time — Native ARM Runner

## What changed

`build-deploy` job in `.github/workflows/deploy.yml` now runs on `ubuntu-24.04-arm` (native arm64 GitHub-hosted runner) instead of `ubuntu-latest` (amd64) + QEMU cross-compilation.

## Why

Docker build steps cross-compiling `linux/arm64` via QEMU on amd64 runners were taking **45-50 minutes per deploy**. Each merged PR was blocking for the better part of an hour, and parallel PR merges serialized behind each deploy. Frontend build (Next.js) was the worst offender — `next build` runs Node.js at 10-30x slower speed under QEMU emulation.

## Expected result

- Build time drops from ~45 min to ~10-15 min per deploy
- Removed `docker/setup-qemu-action` step (unneeded on native arch)
- `platforms: linux/arm64` in `docker/build-push-action` calls still valid — specifies the target, which now matches the runner natively

## Rollback

If `ubuntu-24.04-arm` becomes unavailable (GitHub plan change, runner deprecation, regional outage):

```yaml
build-deploy:
  runs-on: ubuntu-latest
  steps:
    - uses: actions/checkout@v4
    - name: Set up QEMU (for arm64 cross-build)
      uses: docker/setup-qemu-action@v3
      with:
        platforms: arm64
    - name: Set up Docker Buildx
      uses: docker/setup-buildx-action@v3
    # ... rest unchanged
```

## Cost note

GitHub's arm64 runners are billed at 1x the standard rate on paid plans and have free minutes on public repos. For this private repo we're paying the same per-minute rate as amd64 but finishing ~3x faster.

## Validation

First deploy after this change should show `build-deploy` completing in ~10-15 min. If it still takes 40+ min, something went wrong and likely fell back to a slow path — inspect the job log.
