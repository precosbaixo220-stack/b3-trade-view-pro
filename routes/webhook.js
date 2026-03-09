var express = require('express');
var router = express.Router();
if (!global.tvAlerts) global.tvAlerts = [];
router.post('/tradingview', function(req, res) {
    var p = req.body;
    var alert = { type:'tv', symbol:(p.symbol||'').toUpperCase(), action:(p.action||'info'), price:parseFloat(p.price)||0, message:p.message||'Alerta', timestamp:new Date().toISOString() };
    global.tvAlerts.unshift(alert);
    if (global.tvAlerts.length>100) global.tvAlerts=global.tvAlerts.slice(0,100);
    var broadcast = req.app.get('broadcast');
    if (broadcast) broadcast(alert);
    res.json({ success: true, alert: alert });
});
router.get('/alerts', function(req, res) {
    res.json({ success: true, data: (global.tvAlerts||[]).slice(0, 50) });
});
module.exports = router;