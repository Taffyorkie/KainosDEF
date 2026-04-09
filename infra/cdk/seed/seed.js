#!/usr/bin/env node
/**
 * DynamoDB seed script for def-qa-table
 * Usage: node seed.js --table def-qa-table
 *        DEF_TABLE_NAME=def-qa-table node seed.js
 *
 * Items in seed-data.json are stored in DynamoDB JSON format (type descriptors).
 * This script unmarshalls them to plain JS objects, then batch-writes via
 * DynamoDBDocumentClient which re-marshalls automatically.
 */
'use strict';

const { DynamoDBClient }              = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient,
        BatchWriteCommand }           = require('@aws-sdk/lib-dynamodb');
const { unmarshall }                  = require('@aws-sdk/util-dynamodb');
const seedData                        = require('./seed-data.json');

// ─── Resolve table name ───────────────────────────────────────────────────────
const args     = process.argv.slice(2);
const tableArg = args.indexOf('--table');
const tableName =
  tableArg !== -1
    ? args[tableArg + 1]
    : process.env.DEF_TABLE_NAME || process.env.TABLE_NAME;

if (!tableName) {
  console.error(
    'Error: table name required.\n' +
    '  Usage: node seed.js --table <table-name>\n' +
    '  Or set: DEF_TABLE_NAME=<table-name>'
  );
  process.exit(1);
}

// ─── DynamoDB clients ─────────────────────────────────────────────────────────
const client = new DynamoDBClient({
  region: process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || 'eu-west-2',
});
const docClient = DynamoDBDocumentClient.from(client, {
  marshallOptions:   { removeUndefinedValues: true },
  unmarshallOptions: { wrapNumbers: false },
});

// ─── Batch-write helpers ──────────────────────────────────────────────────────

/** Split an array into chunks of at most `size` elements (DynamoDB max = 25). */
function chunk(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

/**
 * Write one batch (up to 25 items) to DynamoDB.
 * Retries any unprocessed items up to 3 times with exponential back-off.
 */
async function writeBatch(items, attempt = 1) {
  const requests = items.map(item => ({ PutRequest: { Item: item } }));
  const result   = await docClient.send(new BatchWriteCommand({
    RequestItems: { [tableName]: requests },
  }));
  const unprocessed = result.UnprocessedItems?.[tableName] ?? [];
  if (unprocessed.length > 0 && attempt <= 3) {
    const delay = attempt * 1000;
    console.log(`  ↩  ${unprocessed.length} unprocessed — retrying in ${delay}ms (attempt ${attempt})`);
    await new Promise(r => setTimeout(r, delay));
    return writeBatch(unprocessed.map(r => r.PutRequest.Item), attempt + 1);
  }
  return unprocessed.length;
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  console.log(`\n🌱  Seeding table: ${tableName}\n`);

  // seed-data.json is an array of plain objects (not DynamoDB JSON format)
  const items = Array.isArray(seedData) ? seedData : seedData.items || [];

  if (items.length === 0) {
    console.log('⚠️  No items found in seed-data.json — nothing to seed.');
    return;
  }

  console.log(`   Found ${items.length} items to seed.`);
  const batches = chunk(items, 25);
  let written = 0;
  let failed  = 0;

  for (let i = 0; i < batches.length; i++) {
    process.stdout.write(`   Batch ${i + 1}/${batches.length} (${batches[i].length} items)...`);
    const unprocessed = await writeBatch(batches[i]);
    written += batches[i].length - unprocessed;
    failed  += unprocessed;
    console.log(` ✅`);
  }

  console.log(`\n✅  Seed complete: ${written} written, ${failed} failed.\n`);
  if (failed > 0) process.exit(1);
}

main().catch(err => {
  console.error('\n❌  Seed failed:', err.message);
  process.exit(1);
});
