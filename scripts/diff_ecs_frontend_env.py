#!/usr/bin/env python3
"""STAGING-001: Diagnose + sync staging frontend env vars against prod.

Why: the staging frontend's `serverApi` calls (Next.js → FastAPI) return 401
because `FASTAPI_SERVICE_KEY` env var is missing on the
`ease-dashboard-staging-frontend` task definition. Prod has it, staging
doesn't. This script diffs the two task defs and (with --apply-staging)
copies the missing-on-staging env keys from prod, registers a new staging
revision, and updates the staging frontend service to use it.

Usage:
    python3 scripts/diff_ecs_frontend_env.py
    python3 scripts/diff_ecs_frontend_env.py --apply-staging

Auth: uses default boto3 chain. Run with credentials that can
ecs:DescribeTaskDefinition + RegisterTaskDefinition + UpdateService.

Skipped when copying:
  - NEXT_PUBLIC_API_URL  (env-specific: prod hits easecompliance.ai,
    staging hits staging.easecompliance.ai)
  - NEXT_PUBLIC_COGNITO_USER_POOL_ID / _CLIENT_ID  (different Cognito
    pools per env)
  - Anything starting with NEXT_PUBLIC_  (build-time, baked into the
    image at docker build, not runtime task-def env)

Secrets (Secrets Manager refs) are reported but NOT auto-synced —
secret values shouldn't blindly carry from prod to staging without
review of which secret the staging container should reference.
"""
from __future__ import annotations

import argparse
import sys

import boto3

PROD_FAMILY = "ease-dashboard-frontend"
STAGING_FAMILY = "ease-dashboard-staging-frontend"
STAGING_SERVICE = "ease-dashboard-staging-frontend"
STAGING_CLUSTER = "ease-dashboard"

# Keys whose values are environment-specific; never copy from prod.
ENV_SPECIFIC_PREFIXES = ("NEXT_PUBLIC_",)
ENV_SPECIFIC_KEYS = {"APP_ENV", "NODE_ENV", "DATABASE_URL"}


def _container(td: dict) -> dict:
    """Find the frontend container in a task def."""
    containers = td.get("containerDefinitions", [])
    if not containers:
        raise SystemExit(f"Task def {td.get('family')} has no containers")
    # Frontend task defs typically have one container; if more, prefer one
    # named 'frontend' or 'web'.
    for c in containers:
        if c.get("name") in ("frontend", "web"):
            return c
    return containers[0]


def _env_keys(container: dict) -> set[str]:
    return {e["name"] for e in container.get("environment", [])}


def _secret_keys(container: dict) -> set[str]:
    return {s["name"] for s in container.get("secrets", [])}


def _env_dict(container: dict) -> dict[str, str]:
    return {e["name"]: e["value"] for e in container.get("environment", [])}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--apply-staging",
        action="store_true",
        help="Copy missing-on-staging env keys from prod, register a new "
             "staging revision, and force-new-deployment.",
    )
    args = parser.parse_args()

    ecs = boto3.client("ecs", region_name="us-east-1")

    prod_td = ecs.describe_task_definition(taskDefinition=PROD_FAMILY)["taskDefinition"]
    staging_td = ecs.describe_task_definition(taskDefinition=STAGING_FAMILY)["taskDefinition"]

    prod_c = _container(prod_td)
    staging_c = _container(staging_td)

    prod_env = _env_keys(prod_c)
    staging_env = _env_keys(staging_c)
    prod_secrets = _secret_keys(prod_c)
    staging_secrets = _secret_keys(staging_c)

    missing_env = prod_env - staging_env
    extra_env = staging_env - prod_env
    missing_secrets = prod_secrets - staging_secrets
    extra_secrets = staging_secrets - prod_secrets

    print(f"=== {PROD_FAMILY}:{prod_td['revision']} vs "
          f"{STAGING_FAMILY}:{staging_td['revision']} ===\n")

    print(f"env vars   prod={len(prod_env)} staging={len(staging_env)}")
    print(f"secrets    prod={len(prod_secrets)} staging={len(staging_secrets)}\n")

    if missing_env:
        print(f"Missing on staging ({len(missing_env)}):")
        for k in sorted(missing_env):
            marker = " [SKIPPED — env-specific]" if (
                k in ENV_SPECIFIC_KEYS
                or any(k.startswith(p) for p in ENV_SPECIFIC_PREFIXES)
            ) else ""
            print(f"  - {k}{marker}")
        print()

    if extra_env:
        print(f"Extra on staging (not on prod) ({len(extra_env)}):")
        for k in sorted(extra_env):
            print(f"  + {k}")
        print()

    if missing_secrets:
        print(f"Missing secrets on staging ({len(missing_secrets)}):")
        for k in sorted(missing_secrets):
            print(f"  - {k}  (NOT auto-synced; review secret ARN before adding)")
        print()

    if extra_secrets:
        print(f"Extra secrets on staging (not on prod) ({len(extra_secrets)}):")
        for k in sorted(extra_secrets):
            print(f"  + {k}")
        print()

    # Filter the env keys we will actually copy.
    to_copy = [
        k for k in missing_env
        if k not in ENV_SPECIFIC_KEYS
        and not any(k.startswith(p) for p in ENV_SPECIFIC_PREFIXES)
    ]

    if not to_copy:
        print("No copyable env diffs. Nothing to apply.")
        return 0

    print(f"Copyable to staging: {sorted(to_copy)}")

    if not args.apply_staging:
        print("\nDry-run only. Re-run with --apply-staging to apply.")
        return 0

    prod_env_dict = _env_dict(prod_c)
    new_staging_env = list(staging_c.get("environment", []))
    for k in to_copy:
        new_staging_env.append({"name": k, "value": prod_env_dict[k]})

    staging_c["environment"] = new_staging_env

    register_kwargs = {
        "family": staging_td["family"],
        "containerDefinitions": staging_td["containerDefinitions"],
        "executionRoleArn": staging_td.get("executionRoleArn"),
        "networkMode": staging_td.get("networkMode", "awsvpc"),
        "requiresCompatibilities": staging_td.get("requiresCompatibilities", ["FARGATE"]),
        "cpu": staging_td.get("cpu"),
        "memory": staging_td.get("memory"),
    }
    if staging_td.get("taskRoleArn"):
        register_kwargs["taskRoleArn"] = staging_td["taskRoleArn"]
    if staging_td.get("runtimePlatform"):
        register_kwargs["runtimePlatform"] = staging_td["runtimePlatform"]
    if staging_td.get("volumes"):
        register_kwargs["volumes"] = staging_td["volumes"]

    new = ecs.register_task_definition(**register_kwargs)
    new_rev = new["taskDefinition"]["revision"]
    print(f"\nRegistered: {STAGING_FAMILY}:{new_rev}")

    ecs.update_service(
        cluster=STAGING_CLUSTER,
        service=STAGING_SERVICE,
        taskDefinition=f"{STAGING_FAMILY}:{new_rev}",
        forceNewDeployment=True,
    )
    print(f"Service {STAGING_SERVICE} updated; rolling deployment in progress.")
    print("Wait ~2-3 min for the new task to stabilize, then re-test the wizard.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
