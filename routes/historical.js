var express = require('express');
var router = express.Router();
var cache = require('../services/cache');
var yahoo = require('../services/yahooFinance');
var brapi = require('../services/brapi');
var engine = require('../services/signalEngine');
router.get('/:symbol', async function(req, res) {
    try {
        var symbol = req.params.symbol.toUpperCase();
        var period = req.query.period || '6mo';
        var interval = req.query.interval || '1d';
        var result = await cache.getOrFetch('h_'+symbol+'_'+period, async function() {
            try { return await yahoo.getHistorical(symbol, period, interval); }
            catch (e) { return await brapi.getHistorical(symbol, period, interval); }
        }, 300);
        res.json({ success: true, symbol: symbol, count: result.data.length, data: result.data });
    } catch (e) { res.status(500).json({ success: false, error: e.message }); }
});
router.get('/:symbol/indicators', async function(req, res) {
    try {
        var symbol = req.params.symbol.toUpperCase();
        var period = req.query.period || '6mo';
        var interval = req.query.interval || '1d';
        var candles;
        try { candles = await yahoo.getHistorical(symbol, period, interval); }
        catch (e) { candles = await brapi.getHistorical(symbol, period, interval); }
        if (!candles || candles.length < 30) return res.status(400).json({ success: false, error: 'Dados insuficientes' });
        var signal = engine.analyze(candles);
        res.json({ success: true, symbol: symbol, candles: candles, indicators: signal.indicators, signal: signal });
    } catch (e) { res.status(500).json({ success: false, error: e.message }); }
});
module.exports = router;