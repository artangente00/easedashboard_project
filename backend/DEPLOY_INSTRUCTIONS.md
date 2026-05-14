# Deploy API to ECS

1. Build Docker image: `docker build --platform linux/arm64 -t 038329057502.dkr.ecr.us-east-1.amazonaws.com/ease-dashboard-api:latest --no-cache .`
2. Login to ECR: `aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin 038329057502.dkr.ecr.us-east-1.amazonaws.com`
3. Push: `docker push 038329057502.dkr.ecr.us-east-1.amazonaws.com/ease-dashboard-api:latest`
4. Force new deployment: `aws ecs update-service --cluster ease-dashboard --service ease-dashboard-api --force-new-deployment --region us-east-1`
5. Wait for healthy: `aws ecs wait services-stable --cluster ease-dashboard --services ease-dashboard-api --region us-east-1`

The API task definition (ease-dashboard-api:1) already has all env vars configured.
The ALB routes /api/* and /health to the API target group on port 8000.
