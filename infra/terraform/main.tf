terraform {
  required_version = ">= 1.6"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.80"
    }
  }

  # Remote state with locking. Prevents two people (or two CI runs) from
  # applying at the same time and creating a drift race.
  backend "s3" {
    bucket         = "ease-dashboard-terraform-state"
    key            = "ease-dashboard/terraform.tfstate"
    region         = "us-east-1"
    encrypt        = true
    dynamodb_table = "ease-dashboard-terraform-locks"
  }
}

provider "aws" {
  region = "us-east-1"

  default_tags {
    tags = {
      Project     = "ease-dashboard"
      Environment = "production"
      ManagedBy   = "terraform"
    }
  }
}

# ─── Shared locals ────────────────────────────────────────────────────

locals {
  account_id            = "038329057502"
  region                = "us-east-1"
  cognito_pool          = "us-east-1_Viy84suk7"
  cognito_staging_pool  = "us-east-1_or6HqBkEg"
  ecs_task_role         = "ease-dashboard-ecs-task"
}
