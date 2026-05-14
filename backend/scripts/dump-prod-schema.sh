#!/usr/bin/env bash
# One-shot pg_dump of prod RDS schema to backend/migrations/baseline.sql
#
# HOW THIS WORKS:
# 1. Registers an ECS task definition using postgres:17-alpine
# 2. Runs it in ease-dashboard cluster, private subnets, ECS SG (RDS access)
# 3. pg_dump output goes to CloudWatch Logs
# 4. We pull logs, assemble baseline.sql, clean up task def
#
# PREREQ: aws cli authenticated, backend/.env contains DATABASE_URL

set -euo pipefail

REGION="us-east-1"
CLUSTER="ease-dashboard"
TASK_FAMILY="ease-schema-dump"
LOG_GROUP="/ecs/ease-schema-dump"
OUT_FILE="backend/migrations/baseline.sql"
EXEC_ROLE_ARN="arn:aws:iam::038329057502:role/ease-dashboard-ecs-execution"
PRIVATE_SUBNETS="subnet-0cb9db2eaea4378f0,subnet-007fec31b0604c4c1"
ECS_SG="sg-00424b6658d40047b"

cd "$(dirname "$0")/../.."

if [ ! -f backend/.env ]; then
  echo "ERROR: backend/.env not found"
  exit 1
fi
DATABASE_URL=$(grep '^DATABASE_URL=' backend/.env | cut -d= -f2-)
PG_URL=$(echo "$DATABASE_URL" | sed 's|postgresql+asyncpg://|postgresql://|')

if [ -z "$PG_URL" ]; then
  echo "ERROR: could not parse DATABASE_URL"
  exit 1
fi

echo "[1a/8] Ensuring CloudWatch log group exists..."
aws logs create-log-group --region "$REGION" --log-group-name "$LOG_GROUP" 2>/dev/null || true
aws logs put-retention-policy --region "$REGION" --log-group-name "$LOG_GROUP" --retention-in-days 7 2>/dev/null || true

echo "[1/8] Registering task definition $TASK_FAMILY..."
TASKDEF_JSON=$(cat <<JSON
{
  "family": "$TASK_FAMILY",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "512",
  "memory": "1024",
  "executionRoleArn": "$EXEC_ROLE_ARN",
  "containerDefinitions": [
    {
      "name": "dumper",
      "image": "postgres:17-alpine",
      "essential": true,
      "command": ["sh","-c","pg_dump --schema-only --no-owner --no-privileges --no-security-labels --exclude-table=alembic_version \"\$PG_URL\" && echo '__DUMP_COMPLETE__'"],
      "environment": [{"name":"PG_URL","value":"$PG_URL"}],
      "logConfiguration": {
        "logDriver": "awslogs",
        "options": {
          "awslogs-group": "$LOG_GROUP",
          "awslogs-region": "$REGION",
          "awslogs-stream-prefix": "dumper",
          "awslogs-create-group": "true"
        }
      }
    }
  ]
}
JSON
)

TASKDEF_ARN=$(aws ecs register-task-definition \
  --region "$REGION" --cli-input-json "$TASKDEF_JSON" \
  --query 'taskDefinition.taskDefinitionArn' --output text)
echo "Registered: $TASKDEF_ARN"

echo "[2/8] Running task..."
TASK_ARN=$(aws ecs run-task \
  --region "$REGION" --cluster "$CLUSTER" --task-definition "$TASK_FAMILY" \
  --launch-type FARGATE \
  --network-configuration "awsvpcConfiguration={subnets=[$PRIVATE_SUBNETS],securityGroups=[$ECS_SG],assignPublicIp=DISABLED}" \
  --query 'tasks[0].taskArn' --output text)
TASK_ID=$(echo "$TASK_ARN" | awk -F'/' '{print $NF}')
echo "Task: $TASK_ID"

echo "[3/8] Waiting for task to stop (up to 5 min)..."
aws ecs wait tasks-stopped --region "$REGION" --cluster "$CLUSTER" --tasks "$TASK_ARN"

echo "[4/8] Checking exit code..."
EXIT_CODE=$(aws ecs describe-tasks --region "$REGION" --cluster "$CLUSTER" --tasks "$TASK_ARN" \
  --query 'tasks[0].containers[0].exitCode' --output text)
STOP_REASON=$(aws ecs describe-tasks --region "$REGION" --cluster "$CLUSTER" --tasks "$TASK_ARN" \
  --query 'tasks[0].stoppedReason' --output text)
echo "Exit code: $EXIT_CODE | Reason: $STOP_REASON"

echo "[5/8] Pulling CloudWatch logs..."
LOG_STREAM="dumper/dumper/$TASK_ID"
TMP=$(mktemp)
NEXT_TOKEN=""
while : ; do
  if [ -z "$NEXT_TOKEN" ]; then
    RESP=$(aws logs get-log-events --region "$REGION" \
      --log-group-name "$LOG_GROUP" --log-stream-name "$LOG_STREAM" \
      --start-from-head --output json)
  else
    RESP=$(aws logs get-log-events --region "$REGION" \
      --log-group-name "$LOG_GROUP" --log-stream-name "$LOG_STREAM" \
      --start-from-head --next-token "$NEXT_TOKEN" --output json)
  fi
  echo "$RESP" | python3 -c 'import sys,json; [print(e["message"]) for e in json.load(sys.stdin)["events"]]' >> "$TMP"
  NEW_TOKEN=$(echo "$RESP" | python3 -c 'import sys,json; print(json.load(sys.stdin).get("nextForwardToken",""))')
  if [ "$NEW_TOKEN" = "$NEXT_TOKEN" ] || [ -z "$NEW_TOKEN" ]; then break; fi
  NEXT_TOKEN="$NEW_TOKEN"
done

echo "[6/8] Verifying dump completeness..."
if ! grep -q "__DUMP_COMPLETE__" "$TMP"; then
  echo "ERROR: __DUMP_COMPLETE__ sentinel not found — dump may be truncated."
  tail -20 "$TMP"
  exit 1
fi
grep -v "__DUMP_COMPLETE__" "$TMP" > "$OUT_FILE"
echo "Wrote $OUT_FILE ($(wc -l < $OUT_FILE) lines, $(wc -c < $OUT_FILE) bytes)"

echo "[7/8] Deregistering task definition..."
REV=$(echo "$TASKDEF_ARN" | awk -F: '{print $NF}')
aws ecs deregister-task-definition --region "$REGION" \
  --task-definition "${TASK_FAMILY}:${REV}" >/dev/null
echo "Deregistered ${TASK_FAMILY}:${REV}"

echo "[8/8] Done."
