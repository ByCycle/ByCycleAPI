'use strict';

let moment = require('moment');
let _ = require('lodash');
let createJsonHttpClient = require('./json-http-client');

let sortBy = _.sortBy;
let extend = _.extend;

/* eslint-disable camelcase */
module.exports = function (appID, appKey) {
  let client = createJsonHttpClient('https://api.traveltimeapp.com/');
  let requiredParams = {
    app_id: appID,
    app_key: appKey
  };

  return {
    getRoute: getRoute.bind(null, client, requiredParams)
  };
};

function getRoute(client, requiredParams, origin, maxTime, destinations) {
  let data = extend({}, requiredParams, {
    target: {
      coords: origin,
      mode: 'cycling',
      travel_time: maxTime,
      start_time: moment().add(1, 'hour').toISOString()
    },
    points: destinations
  });

  return new Promise(function (resolve, reject) {
    client.post('v3/routes', data)
    .then(function (response) {
      if (response.statusCode !== 200) {
        resolve({
          statusCode: response.statusCode
        });
        return;
      }

      let body = response.body;
      if (body.code) {
        reject(new Error('travel time api error response, code: ' + body.code));
        return;
      }

      let routes = Object.keys(body).map(function (id) {
        let dest = body[id];
        dest.id = id;

        return dest;
      });

      routes = sortBy(routes, 'time');

      resolve({
        statusCode: 200,
        routes: routes
      });
    })
    .catch(reject);
  });
}
