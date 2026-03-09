var yahooFinance = require('yahoo-finance2').default;
function sym(s) { return (s.indexOf('.') >= 0 || s.charAt(0) === '^') ? s : s + '.SA'; }
module.exports = {
    async getQuote(symbol) {
        var r = await yahooFinance.quote(sym(symbol));
        return { symbol: symbol, shortName: r.shortName || symbol, price: r.regularMarketPrice,
            previousClose: r.regularMarketPreviousClose, open: r.regularMarketOpen,
            high: r.regularMarketDayHigh, low: r.regularMarketDayLow, close: r.regularMarketPrice,
            volume: r.regularMarketVolume, change: r.regularMarketChange,
            changePercent: r.regularMarketChangePercent, updatedAt: new Date().toISOString(), source: 'yahoo' };
    },
    async getMultipleQuotes(symbols) {
        var results = await yahooFinance.quote(symbols.map(sym));
        var arr = Array.isArray(results) ? results : [results];
        return arr.map(function(r, i) { return { symbol: symbols[i] || r.symbol, shortName: r.shortName || symbols[i],
            price: r.regularMarketPrice, previousClose: r.regularMarketPreviousClose,
            open: r.regularMarketOpen, high: r.regularMarketDayHigh, low: r.regularMarketDayLow,
            close: r.regularMarketPrice, volume: r.regularMarketVolume,
            change: r.regularMarketChange, changePercent: r.regularMarketChangePercent,
            updatedAt: new Date().toISOString(), source: 'yahoo' }; });
    },
    async getHistorical(symbol, period, interval) {
        period = period || '6mo'; interval = interval || '1d';
        var days = { '1d':1,'5d':5,'1mo':30,'3mo':90,'6mo':180,'1y':365,'2y':730 };
        var d = days[period] || 180; var start = new Date(); start.setDate(start.getDate() - d);
        var result = await yahooFinance.historical(sym(symbol), { period1: start.toISOString().split('T')[0], interval: interval });
        return result.filter(function(c) { return c.open && c.close; }).map(function(c) {
            return { time: Math.floor(new Date(c.date).getTime() / 1000),
                open: parseFloat(c.open.toFixed(2)), high: parseFloat(c.high.toFixed(2)),
                low: parseFloat(c.low.toFixed(2)), close: parseFloat(c.close.toFixed(2)), volume: c.volume || 0 }; });
    },
    async getIbovespa() {
        var r = await yahooFinance.quote('^BVSP');
        return { symbol: 'IBOVESPA', price: r.regularMarketPrice, change: r.regularMarketChange,
            changePercent: r.regularMarketChangePercent, previousClose: r.regularMarketPreviousClose, source: 'yahoo' };
    },
    async getDollar() {
        var r = await yahooFinance.quote('USDBRL=X');
        return { symbol: 'USD/BRL', price: r.regularMarketPrice, change: r.regularMarketChange,
            changePercent: r.regularMarketChangePercent, source: 'yahoo' };
    }
};
