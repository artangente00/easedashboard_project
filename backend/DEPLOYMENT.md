# Deployment Notes

## ECS Health Check Grace Period
ECS services MUST have healthCheckGracePeriodSeconds >= 60.
FastAPI takes ~5-15s to start (JWKS download + connection pool init).
Without grace period, ALB marks tasks unhealthy and terminates them before ready.

Set via: aws ecs update-service --cluster ease-dashboard --service ease-dashboard-api --health-check-grace-period-seconds 60

## Connection Pool Limits
pool_size=5, max_overflow=5 → 10 connections per task.
RDS allows ~90 connections → max ~9 ECS tasks before exhaustion.
Add PgBouncer (transaction mode) before scaling past 4 tasks.

## Scaling to Production
1. Add PgBouncer sidecar to ECS task definition
2. Set pool_size=1, max_overflow=0 in database.py
3. Configure ElastiCache Redis for dashboard metrics cache
4. Enable RDS Multi-AZ for HA
