#!/usr/bin/env python3
"""
Add NEXT_PUBLIC_API_URL and NEXT_PUBLIC_SERVICE_KEY to the ECS frontend task definition.

Usage:
    python3 scripts/update_ecs_frontend_env.py

Reads the current frontend task def, injects the two env vars if missing,
and registers a new revision.
"""
import json
import boto3

TASK_FAMILY = "ease-dashboard-frontend"
NEW_ENV_VARS = {
    "NEXT_PUBLIC_API_URL": "https://easecompliance.ai/api/v1",
    # NEXT_PUBLIC_SERVICE_KEY removed — service keys must not be in browser bundles.
    # The FASTAPI_SERVICE_KEY is injected at runtime (not build time) for server-to-server only.
}


def main():
    ecs = boto3.client("ecs", region_name="us-east-1")

    # 1. Describe latest task definition
    resp = ecs.describe_task_definition(taskDefinition=TASK_FAMILY)
    td = resp["taskDefinition"]

    # 2. Find the frontend container
    container = td["containerDefinitions"][0]
    existing_env = container.get("environment", [])
    existing_names = {e["name"] for e in existing_env}

    added = []
    for name, value in NEW_ENV_VARS.items():
        if name not in existing_names:
            existing_env.append({"name": name, "value": value})
            added.append(name)

    if not added:
        print("All env vars already present. No update needed.")
        return

    container["environment"] = existing_env

    # 3. Register new revision (strip read-only fields)
    register_kwargs = {
        "family": td["family"],
        "containerDefinitions": td["containerDefinitions"],
        "taskRoleArn": td.get("taskRoleArn", ""),
        "executionRoleArn": td.get("executionRoleArn", ""),
        "networkMode": td.get("networkMode", "awsvpc"),
        "requiresCompatibilities": td.get("requiresCompatibilities", ["FARGATE"]),
        "cpu": td.get("cpu", "256"),
        "memory": td.get("memory", "512"),
    }
    # Include volumes if present
    if td.get("volumes"):
        register_kwargs["volumes"] = td["volumes"]

    new_td = ecs.register_task_definition(**register_kwargs)
    new_rev = new_td["taskDefinition"]["revision"]
    print(f"Registered new revision: {TASK_FAMILY}:{new_rev}")
    print(f"Added env vars: {', '.join(added)}")


if __name__ == "__main__":
    main()
