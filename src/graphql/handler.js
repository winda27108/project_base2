const { graphql } = require('graphql');
const { schema, root } = require('./schema');

module.exports = function graphqlHandler(req, res) {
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
      rootValue: root,
    });
    res.statusCode = 200;
    res.end(JSON.stringify(result));
  });
};