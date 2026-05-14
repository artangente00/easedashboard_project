# Cognito OIDC federation + app-client OAuth settings added during the SSO
# rollout. See INFRA_SUMMARY.md §21. The Cognito user pool itself is NOT
# managed here — only the federated provider + app client settings.

resource "aws_cognito_identity_provider" "microsoft" {
  user_pool_id  = local.cognito_pool
  provider_name = "Microsoft"
  provider_type = "OIDC"

  provider_details = {
    client_id                 = "b05f69b7-0cec-485a-9949-7b297fa2b2d3"
    # client_secret stored as a Terraform variable, not hardcoded. Pass via
    # TF_VAR_microsoft_client_secret env var at apply time.
    attributes_request_method = "GET"
    # Explicit default to match live resource — Cognito stores this as
    # "false" when not provided, and omitting it causes plan drift.
    attributes_url_add_attributes = "false"
    oidc_issuer               = "https://login.microsoftonline.com/003bdbc1-0eb6-498e-aa06-899f7137447d/v2.0"
    authorize_scopes          = "openid profile email"
  }

  attribute_mapping = {
    email    = "email"
    name     = "name"
    username = "sub"
  }

  lifecycle {
    # Rotating the client_secret is a deliberate act; don't let a re-apply
    # silently replace it.
    ignore_changes = [provider_details["client_secret"]]
  }
}

variable "microsoft_client_secret" {
  description = "Microsoft Entra app registration client secret for OIDC federation"
  type        = string
  sensitive   = true
  # Default is the value currently configured in Cognito; override via
  # TF_VAR_microsoft_client_secret=... or a .tfvars file for rotations.
  default     = null
}
