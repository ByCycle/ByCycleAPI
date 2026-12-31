'use strict';

let test = require('node:test');
let assert = require('node:assert/strict');
let createJsonHttpClient = require('../dev/lib/json-http-client');

test('provider clients reject insecure HTTP base URLs', function () {
  assert.throws(function () {
    createJsonHttpClient('http://api.visitbritain.com/');
  }, /HTTPS/);
});

test('provider clients reject unapproved hosts', function () {
  assert.throws(function () {
    createJsonHttpClient('https://example.com/');
  }, /approved host/);
});

test('provider requests reject redirects', async function () {
  let originalFetch = global.fetch;

  global.fetch = async function () {
    return new Response(null, {
      status: 307,
      headers: { location: 'http://example.com/' }
    });
  };

  try {
    let client = createJsonHttpClient('https://api.visitbritain.com/');
    await assert.rejects(client.get('items'), /unexpected redirect/);
  } finally {
    global.fetch = originalFetch;
  }
});

test('VisitBritain client sends API key only over HTTPS', async function () {
  let originalFetch = global.fetch;
  let requestedUrl;

  global.fetch = async function (url) {
    requestedUrl = String(url);
    return new Response(JSON.stringify({ data: [] }), {
      status: 200,
      headers: { 'content-type': 'application/json' }
    });
  };

  try {
    let visitBritain = require('../dev/lib/visit-britain-api');
    let client = visitBritain('test-secret');
    await client.categories();

    let parsed = new URL(requestedUrl);
    assert.equal(parsed.protocol, 'https:');
    assert.equal(parsed.hostname, 'api.visitbritain.com');
    assert.equal(parsed.searchParams.get('t'), 'test-secret');
  } finally {
    global.fetch = originalFetch;
  }
});

test('TravelTime client posts credentials only over HTTPS', async function () {
  let originalFetch = global.fetch;
  let requestedUrl;
  let requestedOptions;

  global.fetch = async function (url, options) {
    requestedUrl = String(url);
    requestedOptions = options;
    return new Response(JSON.stringify({}), {
      status: 200,
      headers: { 'content-type': 'application/json' }
    });
  };

  try {
    let travelTime = require('../dev/lib/travel-time-api');
    let client = travelTime('test-id', 'test-secret');
    await client.getRoute([51.5, -0.1], 3600, { n1: [51.51, -0.09] });

    let parsed = new URL(requestedUrl);
    let payload = JSON.parse(requestedOptions.body);
    assert.equal(parsed.protocol, 'https:');
    assert.equal(parsed.hostname, 'api.traveltimeapp.com');
    assert.equal(requestedOptions.method, 'POST');
    assert.equal(payload.app_id, 'test-id');
    assert.equal(payload.app_key, 'test-secret');
  } finally {
    global.fetch = originalFetch;
  }
});
