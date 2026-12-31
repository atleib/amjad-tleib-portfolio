variable "aws_region" {
  description = "Region for the state bucket and the main infrastructure."
  type        = string
  default     = "us-east-2"
}

variable "project_name" {
  description = "Prefix for resource names."
  type        = string
  default     = "amjad-portfolio"
}
