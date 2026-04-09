// ============================================================================
// Kainos DEF — Lambda API Handler (placeholder stub)
// Node.js 20 | AWS SDK v3 | DynamoDB DocumentClient
// Replace this stub with the full implementation when building DEF API routes.
// See docs/architecture/API_CONTRACT.md for endpoint specifications.
// ============================================================================
'use strict';

const { DynamoDBClient }    = require('@aws-sdk/client-dynamodb');
const {
  DynamoDBDocumentClient,
  GetCommand, QueryCommand, PutCommand,
  UpdateCommand, DeleteCommand, ScanCommand,
} = require('@aws-sdk/lib-dynamodb');

// ─── Config ──────────────────────────────────────────────────────────────────

const TABLE  = process.env.TABLE_NAME         || 'def-qa-table';
const REGION = process.env.AWS_REGION
             || process.env.AWS_DEFAULT_REGION || 'eu-west-2';

const raw = new DynamoDBClient({ region: REGION });
const ddb = DynamoDBDocumentClient.from(raw, {
  marshallOptions:   { removeUndefinedValues: true },
  unmarshallOptions: { wrapNumbers: false },
});

// ─── CORS ─────────────────────────────────────────────────────────────────────

const CORS = {
  'Content-Type': 'application/json',
  // PROTOTYPE: Restrict to CloudFront domain before production.
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type,X-Api-Key,Authorization',
};

// ─── Utility helpers ─────────────────────────────────────────────────────────

function ok(body, status = 200) {
  return { statusCode: status, headers: CORS, body: JSON.stringify(body) };
}

function fail(status, code, message) {
  return { statusCode: status, headers: CORS, body: JSON.stringify({ error: { code, message } }) };
}

function log(level, message, extra = {}) {
  console.log(JSON.stringify({ level, message, table: TABLE, ...extra, ts: new Date().toISOString() }));
}

// ─── Router ───────────────────────────────────────────────────────────────────

exports.handler = async function handler(event) {
  const method = event.httpMethod || '';
  const path   = event.path       || '';

  log('INFO', 'Request received', { method, path });

  // CORS preflight
  if (method === 'OPTIONS') return ok({});

  try {
    // ── Projects ──────────────────────────────────────────────────────────────
    if (method === 'GET' && path === '/projects') {
      const result = await ddb.send(new ScanCommand({
        TableName: TABLE,
        FilterExpression: 'begins_with(PK, :prefix)',
        ExpressionAttributeValues: { ':prefix': 'PROJECT#' },
      }));
      return ok(result.Items || []);
    }

    if (method === 'GET' && path.match(/^\/projects\/[^/]+$/)) {
      const projectId = path.split('/')[2];
      const result = await ddb.send(new GetCommand({
        TableName: TABLE,
        Key: { PK: `PROJECT#${projectId}`, SK: 'METADATA' },
      }));
      if (!result.Item) return fail(404, 'NOT_FOUND', `Project ${projectId} not found`);
      return ok(result.Item);
    }

    // ── RAIDD ─────────────────────────────────────────────────────────────────
    if (method === 'GET' && path.match(/^\/projects\/[^/]+\/raidd$/)) {
      const projectId = path.split('/')[2];
      const result = await ddb.send(new QueryCommand({
        TableName: TABLE,
        KeyConditionExpression: 'PK = :pk AND begins_with(SK, :prefix)',
        ExpressionAttributeValues: {
          ':pk':     `PROJECT#${projectId}`,
          ':prefix': 'RAIDD#',
        },
      }));
      return ok(result.Items || []);
    }

    // ── Actions ───────────────────────────────────────────────────────────────
    if (method === 'GET' && path === '/actions') {
      const result = await ddb.send(new ScanCommand({
        TableName: TABLE,
        FilterExpression: 'begins_with(PK, :prefix)',
        ExpressionAttributeValues: { ':prefix': 'ACTION#' },
      }));
      return ok(result.Items || []);
    }

    // ── Config ────────────────────────────────────────────────────────────────
    if (method === 'GET' && path === '/config') {
      const result = await ddb.send(new GetCommand({
        TableName: TABLE,
        Key: { PK: 'CONFIG#APP', SK: 'METADATA' },
      }));
      return ok(result.Item || { appName: 'Kainos DEF', version: '0.1.0' });
    }

    // ── Fallback ──────────────────────────────────────────────────────────────
    log('WARN', 'Route not found', { method, path });
    return fail(404, 'ROUTE_NOT_FOUND', `${method} ${path} is not a recognised DEF API route`);

  } catch (err) {
    log('ERROR', 'Unhandled error', { error: err.message, stack: err.stack });
    return fail(500, 'INTERNAL_ERROR', 'An unexpected error occurred');
  }
};
