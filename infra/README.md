# DEF Infrastructure

The DEF infrastructure is defined as code using **AWS CDK (TypeScript)** and deployed to `eu-west-2` (London).

## Structure

```
infra/
├── DEPLOY.md          — Step-by-step deployment guide
└── cdk/
    ├── bin/app.ts     — CDK app entry point (DefStack)
    ├── lib/
    │   ├── def-stack.ts   — Main stack (composes all constructs)
    │   ├── database.ts    — DynamoDB (def-qa-table, GSI1+GSI2)
    │   ├── api.ts         — Lambda + API Gateway
    │   └── frontend.ts    — S3 + CloudFront (OAC)
    ├── functions/
    │   └── api-handler/
    │       ├── index.js   — Lambda handler stub
    │       └── package.json
    └── seed/
        ├── seed.js        — DynamoDB seed script
        ├── seed-data.json — Initial seed data
        └── package.json
```

## Quick Reference

| Resource | Name |
|----------|------|
| Stack | `DefStack` |
| DynamoDB table | `def-qa-table` |
| Lambda function | `def-api-handler` |
| API Gateway stage | `def-qa-api/qa` |
| S3 bucket | `def-qa-frontend-{account}-{region}` |

See [DEPLOY.md](DEPLOY.md) for full deployment instructions.
