'use strict';

module.exports = function createJsonHttpClient(baseUrl) {
  let url = new URL(baseUrl);

  if (url.protocol !== 'https:' || url.hostname !== 'api.traveltimeapp.com' && url.hostname !== 'api.visitbritain.com') {
    throw new Error('provider API base URL must use HTTPS and a fixed approved host');
  }

  return {
    get: get.bind(null, url),
    post: post.bind(null, url)
  };
};

async function get(baseUrl, path, query) {
  let url = new URL(path.replace(/^\/+/, ''), baseUrl);

  if (query) {
    Object.keys(query).forEach(function (key) {
      url.searchParams.set(key, query[key]);
    });
  }

  return request(url, {
    method: 'GET'
  });
}

async function post(baseUrl, path, body) {
  let url = new URL(path.replace(/^\/+/, ''), baseUrl);

  return request(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json'
    },
    body: JSON.stringify(body)
  });
}

async function request(url, options) {
  if (url.protocol !== 'https:' ||
      url.hostname !== 'api.traveltimeapp.com' && url.hostname !== 'api.visitbritain.com') {
    throw new Error('provider request must use HTTPS and a fixed approved host');
  }

  let controller = new AbortController();
  let timeout = setTimeout(function () {
    controller.abort();
  }, 10000);

  try {
    let response = await fetch(url, Object.assign({}, options, {
      signal: controller.signal,
      redirect: 'manual'
    }));

    if (response.status >= 300 && response.status < 400) {
      throw new Error('provider returned an unexpected redirect');
    }

    let text = await response.text();
    let body = text ? JSON.parse(text) : null;

    return {
      statusCode: response.status,
      body: body
    };
  } finally {
    clearTimeout(timeout);
  }
}
