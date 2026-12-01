async function shopifyGraphQL(token, query, variables = {}) {
  // Shopify rate-limits by query cost; when it says THROTTLED, wait and retry
  // instead of failing the whole run (the nightly job fetches ~14k products).
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`https://${SHOPIFY_STORE}/admin/api/${API_VERSION}/graphql.json`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Access-Token': token,
      },
      body: JSON.stringify({ query, variables }),
    });
    const data = await res.json();
    const throttled = res.status === 429 || (Array.isArray(data.errors) && data.errors.some((e) => e && e.extensions && e.extensions.code === 'THROTTLED'));
    if (throttled && attempt < 8) {
      await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
      continue;
    }
    if (data.errors) throw new Error(`Shopify GraphQL error: ${JSON.stringify(data.errors)}`);
    return data.data;
  }
}
