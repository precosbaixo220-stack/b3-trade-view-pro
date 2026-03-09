const axios = require('axios');
const BASE = 'https://brapi.dev/api';
function fmt(r) {
    return {
        symbol: r.symbol, shortName: r.shortName || r.longName || r.symbol,
        longName: r.longName || r.shortName || r.symbol,
        price: r.regularMarketPrice, previousClose: r.regularMarketPreviousClose,
        open: r.regularMarketOpen, high: r.regularMarketDayHigh,
        low: r.regularMarketDayLow, close: r.regularMarketPrice,
        volume: r.regularMarketVolume, change: r.regularMarketChange,
        changePercent: r.regularMarketChangePercent, marketCap: r.marketCap,
        avgVolume: r.averageDailyVolume3Month,
        fiftyTwoWeekHigh: r.fiftyTwoWeekHigh, fiftyTwoWeekLow: r.fiftyTwoWeekLow,
        updatedAt: r.regularMarketTime ? new Date(r.regularMarketTime * 1000).toISOString() : new Date().toISOString(),
        source: 'brapi'
    };
}
module.exports = {
    async getQuote(symbol) {
        var res = await axios.get(BASE + '/quote/' + symbol, { params: { token: process.env.BRAPI_TOKEN }, timeout: 10000 });
        if (res.data && res.data.results && res.data.results[0]) return fmt(res.data.results[0]);
        throw new Error('Sem dados');
    },
    async getMultipleQuotes(symbols) {
        var res = await axios.get(BASE + '/quote/' + symbols.join(','), { params: { token: process.env.BRAPI_TOKEN }, timeout: 15000 });
        return (res.data && res.data.results ? res.data.results : []).map(fmt);
    },
    async getHistorical(symbol, range, interval) {
        range = range || '6mo'; interval = interval || '1d';
        var res = await axios.get(BASE + '/quote/' + symbol, { params: { token: process.env.BRAPI_TOKEN, range: range, interval: interval, fundamental: false }, timeout: 15000 });
        var result = res.data && res.data.results ? res.data.results[0] : null;
        if (result && result.historicalDataPrice) {
            return result.historicalDataPrice.map(function(c) { return { time: c.date, open: c.open, high: c.high, low: c.low, close: c.close, volume: c.volume }; });
        }
        return [];
    }
};
