var express = require('express');
var router = express.Router();
var yahoo = require('../services/yahooFinance');
var brapi = require('../services/brapi');
var engine = require('../services/signalEngine');
var TA = engine.TA;
router.post('/run', async function(req, res) {
    try {
        var symbol=req.body.symbol||'PETR4';var strategy=req.body.strategy||'ma_cross';
        var period=req.body.period||'1y';var capital=req.body.capital||50000;var riskPct=req.body.riskPercent||1;
        var candles;
        try{candles=await yahoo.getHistorical(symbol.toUpperCase(),period,'1d');}
        catch(e){candles=await brapi.getHistorical(symbol.toUpperCase(),period,'1d');}
        if(!candles||candles.length<60)return res.status(400).json({error:'Dados insuficientes'});
        var ema9=TA.EMA(candles,9),ema21=TA.EMA(candles,21),rsi=TA.RSI(candles,14),macd=TA.MACD(candles),bb=TA.BB(candles,20,2);
        var cap=capital,pos=null,trades=[],equity=[{time:candles[0].time,value:cap}];
        for(var i=55;i<candles.length;i++){var c=candles[i];var sig=null;
            if(strategy==='ma_cross'){if(ema9[i-1].value<=ema21[i-1].value&&ema9[i].value>ema21[i].value)sig='buy';if(ema9[i-1].value>=ema21[i-1].value&&ema9[i].value<ema21[i].value)sig='sell';}
            else if(strategy==='rsi_reversal'){if(rsi[i-1].value<=30&&rsi[i].value>30)sig='buy';if(rsi[i-1].value>=70&&rsi[i].value<70)sig='sell';}
            else{var sc2=0;if(ema9[i].value>ema21[i].value)sc2++;else sc2--;if(rsi[i].value<35)sc2++;else if(rsi[i].value>65)sc2--;if(macd.macd[i].value>macd.signal[i].value)sc2++;else sc2--;if(sc2>=2)sig='buy';if(sc2<=-2)sig='sell';}
            if(!pos&&sig==='buy'){var risk=cap*(riskPct/100);var sd2=Math.abs(c.high-c.low)*2;var qty=Math.floor(risk/sd2);
                if(qty>0&&qty*c.close<=cap*0.5)pos={entry:c.close,qty:qty,stop:c.close-sd2,target:c.close+sd2*3,entryTime:c.time};}
            else if(pos){var ep=null,reason='';
                if(c.low<=pos.stop){ep=pos.stop;reason='stop';}
                else if(c.high>=pos.target){ep=pos.target;reason='alvo';}
                else if(sig==='sell'){ep=c.close;reason='sinal';}
                if(ep){var pnl=(ep-pos.entry)*pos.qty;cap+=pnl;
                    trades.push({entryPrice:parseFloat(pos.entry.toFixed(2)),exitPrice:parseFloat(ep.toFixed(2)),qty:pos.qty,pnl:parseFloat(pnl.toFixed(2)),pnlPercent:parseFloat(((pnl/(pos.entry*pos.qty))*100).toFixed(2)),reason:reason});pos=null;}}
            equity.push({time:c.time,value:parseFloat(cap.toFixed(2))});}
        var wins=trades.filter(function(t){return t.pnl>0;}),losses=trades.filter(function(t){return t.pnl<=0;});
        var tr=((cap-capital)/capital*100);var mx=capital,md=0;
        equity.forEach(function(e){if(e.value>mx)mx=e.value;var d=((mx-e.value)/mx)*100;if(d>md)md=d;});
        var gp=wins.reduce(function(s,t){return s+t.pnl;},0),gl=Math.abs(losses.reduce(function(s,t){return s+t.pnl;},0));
        res.json({success:true,stats:{totalReturn:parseFloat(tr.toFixed(2)),totalTrades:trades.length,wins:wins.length,losses:losses.length,
            winRate:trades.length>0?parseFloat((wins.length/trades.length*100).toFixed(1)):0,
            profitFactor:gl>0?parseFloat((gp/gl).toFixed(2)):0,maxDrawdown:parseFloat(md.toFixed(2))},
            trades:trades.slice(-100),equityCurve:equity});
    } catch(e) { res.status(500).json({success:false,error:e.message}); }
});
module.exports = router;