var express = require('express');
var router = express.Router();
var cache = require('../services/cache');
var yahoo = require('../services/yahooFinance');
router.get('/overview', async function(req, res) {
    try {
        var result = await cache.getOrFetch('mkt', async function() {
            var r = await Promise.allSettled([yahoo.getIbovespa(), yahoo.getDollar()]);
            return { ibovespa: r[0].status==='fulfilled'?r[0].value:null, dollar: r[1].status==='fulfilled'?r[1].value:null };
        }, 30);
        res.json({ success: true, data: result.data });
    } catch (e) { res.status(500).json({ success: false, error: e.message }); }
});
router.get('/status', function(req, res) {
    var h = new Date().getHours(), d = new Date().getDay();
    var status = 'closed', phase = 'Fechado';
    if (d===0||d===6) phase='Fim de semana';
    else if (h<10) { status='pre_market'; phase='Pre-mercado'; }
    else if (h<17) { status='open'; phase='Mercado aberto'; }
    else { phase='After market'; }
    res.json({ success: true, data: { status: status, phase: phase } });
});
router.get('/top-movers', async function(req, res) {
    try {
        var result = await cache.getOrFetch('movers', async function() {
            var a = ['PETR4','VALE3','ITUB4','BBDC4','ABEV3','WEGE3','MGLU3','BBAS3','RENT3','B3SA3','SUZB3','JBSS3','GGBR4','CSNA3','LREN3','HAPV3','RADL3','TOTS3','ELET3','CPLE6'];
            var q = await yahoo.getMultipleQuotes(a);
            var s = q.filter(function(x){return x.changePercent!==undefined&&x.changePercent!==null;}).sort(function(a,b){return b.changePercent-a.changePercent;});
            return { gainers: s.slice(0,5), losers: s.slice(-5).reverse(), all: s };
        }, 60);
        res.json({ success: true, data: result.data });
    } catch (e) { res.status(500).json({ success: false, error: e.message }); }
});
module.exports = router;