const NodeCache = require('node-cache');
const c = new NodeCache({ stdTTL: 60, checkperiod: 30 });
module.exports = {
    get: (k) => c.get(k),
    set: (k, v, ttl) => ttl ? c.set(k, v, ttl) : c.set(k, v),
    del: (k) => c.del(k),
    has: (k) => c.has(k),
    async getOrFetch(key, fn, ttl) {
        ttl = ttl || 60;
        var cached = c.get(key);
        if (cached) return { data: cached, source: 'cache' };
        var data = await fn();
        c.set(key, data, ttl);
        return { data: data, source: 'api' };
    }
};
