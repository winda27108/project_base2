const { graphql } = require('graphql');
const schema = require('./schema');
const buildRoot = require('./resolvers');

module.exports = function createGraphqlHandler(services) {
  const rootValue = buildRoot(services);

  return function handle(req, res) {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', async () => {
      res.setHeader('Content-Type', 'application/json');
      let payload;
      try {
        payload = JSON.parse(body);
      } catch {
        res.statusCode = 400;
        return res.end(JSON.stringify({ errors: [{ message: 'JSON tidak valid' }] }));
      }
      const result = await graphql({
        schema,
        source: payload.query,
        variableValues: payload.variables,
        rootValue,
      });
      res.statusCode = 200;
      res.end(JSON.stringify(result));
    });
  };
};