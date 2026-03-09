var express = require('express');
var router = express.Router();
var cache = require('../services/cache');
var brapi = require('../services/brapi');
var yahoo = require('../services/yahooFinance');
router.get('/batch/:symbols', async function(req, res) {
    try {
        var symbols = req.params.symbols.toUpperCase().split(',').filter(function(s){return s;});
        var result = await cache.getOrFetch('batch_'+symbols.join('_'), async function() {
            try { return await brapi.getMultipleQuotes(symbols); }
            catch (e) { return await yahoo.getMultipleQuotes(symbols); }
        }, 30);
        res.json({ success: true, count: result.data.length, data: result.data });
    } catch (e) { res.status(500).json({ success: false, error: e.message }); }
});
router.get('/:symbol', async function(req, res) {
    try {
        var symbol = req.params.symbol.toUpperCase();
        var result = await cache.getOrFetch('quote_'+symbol, async function() {
            try { return await brapi.getQuote(symbol); }
            catch (e) { return await yahoo.getQuote(symbol); }
        }, 30);
        res.json({ success: true, data: result.data });
    } catch (e) { res.status(500).json({ success: false, error: e.message }); }
});
module.exports = router;
