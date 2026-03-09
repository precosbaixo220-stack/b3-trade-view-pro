require('dotenv').config();
var express = require('express');
var cors = require('cors');
var http = require('http');
var ws = require('ws');
var path = require('path');
var app = express();
var server = http.createServer(app);
var wss = new ws.WebSocketServer({ server: server, path: '/ws' });
var wsClients = new Set();
wss.on('connection', function(socket) {
    wsClients.add(socket);
    socket.send(JSON.stringify({ type: 'connected' }));
    socket.on('close', function() { wsClients.delete(socket); });
    socket.on('error', function() { wsClients.delete(socket); });
});
function broadcast(data) {
    var msg = JSON.stringify(data);
    wsClients.forEach(function(c) { if (c.readyState === 1) c.send(msg); });
}
app.set('broadcast', broadcast);
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/api/market', require('./routes/market'));
app.use('/api/quotes', require('./routes/quotes'));
app.use('/api/historical', require('./routes/historical'));
app.use('/api/webhook', require('./routes/webhook'));
app.use('/api/backtest', require('./routes/backtest'));
app.use('/api/portfolio', require('./routes/portfolio'));
app.get('/api/health', function(req, res) {
    res.json({ status: 'online', uptime: Math.floor(process.uptime()), wsClients: wsClients.size });
});
app.use(function(req, res) {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});
var PORT = process.env.PORT || 3000;
server.listen(PORT, function() {
    console.log('');
    console.log('=== B3 Trade View Pro ONLINE ===');
    console.log('Abra no navegador: http://localhost:' + PORT);
    console.log('================================');
    console.log('');
});
var cache = require('./services/cache');
var brapi = require('./services/brapi');
var ASSETS = ['PETR4','VALE3','ITUB4','BBDC4','ABEV3','WEGE3','MGLU3','BBAS3','RENT3','B3SA3','SUZB3','JBSS3','GGBR4','CSNA3','LREN3','HAPV3','RADL3','TOTS3','ELET3','CPLE6'];
async function autoUpdate() {
    try {
        var q = await brapi.getMultipleQuotes(ASSETS);
        if (q && q.length > 0) { cache.set('all_quotes', q); broadcast({ type: 'quotes_update', data: q }); }
    } catch (e) { console.error('[AUTO]', e.message); }
}
setInterval(function() { var h = new Date().getHours(), d = new Date().getDay(); if (d>=1&&d<=5&&h>=10&&h<18) autoUpdate(); }, 30000);
setTimeout(autoUpdate, 5000);