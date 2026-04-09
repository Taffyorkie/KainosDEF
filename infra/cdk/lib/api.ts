// ApiConstruct — Lambda (Node.js 20) + API Gateway REST API
// DEF endpoints: projects, pillars, RAIDD items, audits, actions, reports, config
// Lambda IAM role: least-privilege, scoped to def-qa-table ARN only
// Stage: qa | Endpoint type: REGIONAL | Access logs to CloudWatch

import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import { Construct } from 'constructs';
import * as path from 'path';

export interface ApiConstructProps {
  /** The DynamoDB table — used to scope the Lambda IAM policy to the exact table ARN. */
  table: dynamodb.Table;
}

export class ApiConstruct extends Construct {
  /** Full API Gateway invoke URL: https://{restApiId}.execute-api.eu-west-2.amazonaws.com/qa/ */
  public readonly apiUrl: string;

  constructor(scope: Construct, id: string, props: ApiConstructProps) {
    super(scope, id);

    const stack = cdk.Stack.of(this);

    // ── Lambda execution role (least privilege) ───────────────────────────────
    const lambdaRole = new iam.Role(this, 'LambdaExecutionRole', {
      roleName: `def-api-handler-role-${stack.region}`,
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
      description:
        'Least-privilege execution role for def-api-handler Lambda. ' +
        'Scoped to def-qa-table ARN and its indexes only.',
    });

    // DynamoDB access: scoped to exact table ARN + index wildcard.
    lambdaRole.addToPolicy(
      new iam.PolicyStatement({
        sid: 'DynamoDBTableAccess',
        effect: iam.Effect.ALLOW,
        actions: [
          'dynamodb:GetItem',
          'dynamodb:PutItem',
          'dynamodb:UpdateItem',
          'dynamodb:DeleteItem',
          'dynamodb:Query',
          'dynamodb:Scan',
          'dynamodb:BatchWriteItem',
        ],
        resources: [
          props.table.tableArn,
          `${props.table.tableArn}/index/*`,
        ],
      }),
    );

    // CloudWatch Logs: scoped to this Lambda's specific log group ARN.
    lambdaRole.addToPolicy(
      new iam.PolicyStatement({
        sid: 'CloudWatchLogsAccess',
        effect: iam.Effect.ALLOW,
        actions: [
          'logs:CreateLogGroup',
          'logs:CreateLogStream',
          'logs:PutLogEvents',
        ],
        resources: [
          `arn:aws:logs:${stack.region}:${stack.account}:log-group:/aws/lambda/def-api-handler:*`,
        ],
      }),
    );

    // ── Lambda function ───────────────────────────────────────────────────────
    // Runtime: Node.js 20.x (LTS)
    // Handler stub: infra/cdk/functions/api-handler/index.js
    const apiLambda = new lambda.Function(this, 'ApiHandler', {
      functionName: 'def-api-handler',
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../functions/api-handler')),
      role: lambdaRole,
      memorySize: 256,
      timeout: cdk.Duration.seconds(30),
      environment: {
        TABLE_NAME: props.table.tableName,
        NODE_ENV: 'production',
        LOG_LEVEL: 'INFO',
      },
      logRetention: logs.RetentionDays.TWO_WEEKS,
    });

    // ── API Gateway REST API ──────────────────────────────────────────────────
    const accessLogGroup = new logs.LogGroup(this, 'ApiAccessLogs', {
      logGroupName: '/aws/apigateway/def-qa-api-access',
      retention: logs.RetentionDays.TWO_WEEKS,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    const api = new apigateway.RestApi(this, 'DefApi', {
      restApiName: 'def-qa-api',
      description: 'Kainos DEF QA REST API — projects, pillars, RAIDD, audits, actions',
      endpointTypes: [apigateway.EndpointType.REGIONAL],
      deployOptions: {
        stageName: 'qa',
        accessLogDestination: new apigateway.LogGroupLogDestination(accessLogGroup),
        accessLogFormat: apigateway.AccessLogFormat.jsonWithStandardFields(),
        loggingLevel: apigateway.MethodLoggingLevel.ERROR,
        dataTraceEnabled: false,
      },
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ['Content-Type', 'Authorization', 'X-Api-Key'],
      },
    });

    // Lambda proxy integration — all routes handled by single function
    const lambdaIntegration = new apigateway.LambdaIntegration(apiLambda, {
      proxy: true,
    });

    // ── Route definitions ─────────────────────────────────────────────────────
    const routes: Array<{ path: string; methods: string[] }> = [
      { path: 'projects',                    methods: ['GET', 'POST'] },
      { path: 'projects/{projectId}',        methods: ['GET', 'PUT', 'DELETE'] },
      { path: 'projects/{projectId}/pillars',methods: ['GET'] },
      { path: 'projects/{projectId}/pillars/{pillarId}', methods: ['GET', 'PUT'] },
      { path: 'projects/{projectId}/raidd',  methods: ['GET', 'POST'] },
      { path: 'projects/{projectId}/raidd/{raiddId}', methods: ['GET', 'PUT', 'DELETE'] },
      { path: 'projects/{projectId}/audits', methods: ['GET', 'POST'] },
      { path: 'projects/{projectId}/audits/{auditId}', methods: ['GET'] },
      { path: 'actions',                     methods: ['GET', 'POST'] },
      { path: 'actions/{actionId}',          methods: ['GET', 'PUT', 'DELETE'] },
      { path: 'reports/sector',              methods: ['GET'] },
      { path: 'config',                      methods: ['GET', 'PUT'] },
    ];

    function addResource(parent: apigateway.IResource, segments: string[]): apigateway.IResource {
      if (segments.length === 0) return parent;
      const [head, ...rest] = segments;
      const existing = parent.getResource(head);
      const resource = existing ?? parent.addResource(head);
      return addResource(resource, rest);
    }

    for (const route of routes) {
      const resource = addResource(api.root, route.path.split('/'));
      for (const method of route.methods) {
        resource.addMethod(method, lambdaIntegration);
      }
    }

    this.apiUrl = api.url;

    // ── Stack Outputs ─────────────────────────────────────────────────────────
    new cdk.CfnOutput(this, 'ApiUrl', {
      value: api.url,
      description: 'API Gateway QA stage invoke URL',
      exportName: 'DefApiUrl',
    });

    new cdk.CfnOutput(this, 'LambdaFunctionName', {
      value: apiLambda.functionName,
      description: 'Lambda function name for the DEF API handler',
      exportName: 'DefLambdaFunctionName',
    });
  }
}
