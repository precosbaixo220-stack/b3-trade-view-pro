function SMA(data, p) {
    return data.map(function(d, i) {
        if (i < p - 1) return { time: d.time, value: null };
        var s = 0; for (var j = 0; j < p; j++) s += data[i - j].close;
        return { time: d.time, value: parseFloat((s / p).toFixed(4)) };
    });
}
function EMA(data, p) {
    var k = 2 / (p + 1); var ema = data[0].close;
    return data.map(function(d, i) {
        ema = i === 0 ? d.close : d.close * k + ema * (1 - k);
        return { time: d.time, value: parseFloat(ema.toFixed(4)) };
    });
}
function RSI(data, p) {
    p = p || 14; var g = 0, l = 0;
    return data.map(function(d, i) {
        if (i === 0) return { time: d.time, value: 50 };
        var ch = d.close - data[i - 1].close;
        if (i <= p) { if (ch > 0) g += ch; else l += Math.abs(ch);
            if (i === p) { g /= p; l /= p; } if (i < p) return { time: d.time, value: 50 };
        } else { g = (g * (p-1) + (ch>0?ch:0))/p; l = (l*(p-1)+(ch<0?Math.abs(ch):0))/p; }
        var rs = l === 0 ? 100 : g / l;
        return { time: d.time, value: parseFloat((100 - 100/(1+rs)).toFixed(2)) };
    });
}
function MACD(data, f, s, sig) {
    f=f||12; s=s||26; sig=sig||9;
    var ef = EMA(data,f), es = EMA(data,s);
    var ml = data.map(function(d,i){ var v=ef[i].value-es[i].value; return {time:d.time, close:v, value:parseFloat(v.toFixed(4))}; });
    var sl = EMA(ml, sig);
    var hist = data.map(function(d,i){ var v=ml[i].value-sl[i].value; return {time:d.time, value:parseFloat(v.toFixed(4)), color: v>=0?'rgba(0,230,118,0.6)':'rgba(255,23,68,0.6)'}; });
    return { macd: ml.map(function(d){return {time:d.time,value:d.value};}), signal: sl, histogram: hist };
}
function BB(data,p,sd) {
    p=p||20; sd=sd||2; var sma=SMA(data,p), upper=[], lower=[];
    data.forEach(function(d,i) {
        if(i<p-1||!sma[i].value){upper.push({time:d.time,value:null});lower.push({time:d.time,value:null});return;}
        var ss=0;for(var j=0;j<p;j++)ss+=Math.pow(data[i-j].close-sma[i].value,2);
        var std=Math.sqrt(ss/p);
        upper.push({time:d.time,value:parseFloat((sma[i].value+sd*std).toFixed(4))});
        lower.push({time:d.time,value:parseFloat((sma[i].value-sd*std).toFixed(4))});
    });
    return {upper:upper, middle:sma, lower:lower};
}
function ATR(data,p) {
    p=p||14;
    var trs=data.map(function(d,i){return i===0?d.high-d.low:Math.max(d.high-d.low,Math.abs(d.high-data[i-1].close),Math.abs(d.low-data[i-1].close));});
    var atr=0;for(var x=0;x<p;x++)atr+=trs[x];atr/=p;
    return data.map(function(d,i){if(i<p)return{time:d.time,value:null};atr=(atr*(p-1)+trs[i])/p;return{time:d.time,value:parseFloat(atr.toFixed(4))};});
}
function Stoch(data,kp,dp) {
    kp=kp||14;dp=dp||3;
    var kArr=data.map(function(d,i){
        if(i<kp-1)return{time:d.time,value:50};
        var hi=-Infinity,lo=Infinity;for(var j=0;j<kp;j++){hi=Math.max(hi,data[i-j].high);lo=Math.min(lo,data[i-j].low);}
        return{time:d.time,value:parseFloat((hi===lo?50:((d.close-lo)/(hi-lo))*100).toFixed(2))};
    });
    var dArr=kArr.map(function(v,i){if(i<dp-1)return{time:v.time,value:v.value};var s=0;for(var j=0;j<dp;j++)s+=kArr[i-j].value;return{time:v.time,value:parseFloat((s/dp).toFixed(2))};});
    return{k:kArr,d:dArr};
}
function Pivots(h,l,c){var p=(h+l+c)/3;return{r3:parseFloat((h+2*(p-l)).toFixed(2)),r2:parseFloat((p+(h-l)).toFixed(2)),r1:parseFloat((2*p-l).toFixed(2)),pivot:parseFloat(p.toFixed(2)),s1:parseFloat((2*p-h).toFixed(2)),s2:parseFloat((p-(h-l)).toFixed(2)),s3:parseFloat((l-2*(h-p)).toFixed(2))};}

function analyze(candles) {
    var n = candles.length;
    if (n < 50) return { signal: 'neutral', confidence: 0 };
    var ind = { sma20:SMA(candles,20), sma50:SMA(candles,50), sma200:SMA(candles,200),
        ema9:EMA(candles,9), ema21:EMA(candles,21), rsi:RSI(candles,14),
        macd:MACD(candles), bb:BB(candles,20,2), atr:ATR(candles,14), stoch:Stoch(candles,14,3) };
    var last=candles[n-1]; var score=0; var reasons=[];
    var rsi=ind.rsi[n-1]?ind.rsi[n-1].value:50;
    if(rsi<25){score+=15;reasons.push('RSI sobrevendido ('+rsi.toFixed(1)+')');}
    else if(rsi<30){score+=12;reasons.push('RSI sobrevendido ('+rsi.toFixed(1)+')');}
    else if(rsi>75){score-=15;reasons.push('RSI sobrecomprado ('+rsi.toFixed(1)+')');}
    else if(rsi>70){score-=12;reasons.push('RSI sobrecomprado ('+rsi.toFixed(1)+')');}
    var mc=ind.macd.macd,ms=ind.macd.signal;
    if(mc[n-2]&&ms[n-2]&&mc[n-2].value<=ms[n-2].value&&mc[n-1].value>ms[n-1].value){score+=20;reasons.push('Cruzamento MACD altista');}
    else if(mc[n-2]&&ms[n-2]&&mc[n-2].value>=ms[n-2].value&&mc[n-1].value<ms[n-1].value){score-=20;reasons.push('Cruzamento MACD baixista');}
    else if(mc[n-1].value>ms[n-1].value)score+=8;else score-=8;
    var sma20=ind.sma20[n-1]?ind.sma20[n-1].value:null;var sma50=ind.sma50[n-1]?ind.sma50[n-1].value:null;
    if(sma20&&sma50){if(last.close>sma20&&sma20>sma50){score+=15;reasons.push('Tendencia de alta');}
    else if(last.close<sma20&&sma20<sma50){score-=15;reasons.push('Tendencia de baixa');}}
    var ema9=ind.ema9[n-1]?ind.ema9[n-1].value:null;var ema21=ind.ema21[n-1]?ind.ema21[n-1].value:null;
    var ema9p=ind.ema9[n-2]?ind.ema9[n-2].value:null;var ema21p=ind.ema21[n-2]?ind.ema21[n-2].value:null;
    if(ema9p&&ema21p&&ema9p<=ema21p&&ema9>ema21){score+=10;reasons.push('EMA9 cruzou acima da EMA21');}
    else if(ema9p&&ema21p&&ema9p>=ema21p&&ema9<ema21){score-=10;reasons.push('EMA9 cruzou abaixo da EMA21');}
    var bbu=ind.bb.upper[n-1]?ind.bb.upper[n-1].value:null;var bbl=ind.bb.lower[n-1]?ind.bb.lower[n-1].value:null;
    if(bbl&&last.close<=bbl){score+=12;reasons.push('Tocou Banda de Bollinger inferior');}
    else if(bbu&&last.close>=bbu){score-=12;reasons.push('Tocou Banda de Bollinger superior');}
    var sk=ind.stoch.k[n-1]?ind.stoch.k[n-1].value:50;
    if(sk<20){score+=8;reasons.push('Estocastico sobrevendido');}else if(sk>80){score-=8;reasons.push('Estocastico sobrecomprado');}
    var avgVol=0;for(var vi=Math.max(0,n-20);vi<n;vi++)avgVol+=(candles[vi].volume||0);avgVol/=20;
    var volR=avgVol>0?(last.volume||0)/avgVol:1;
    if(volR>2&&last.close>last.open){score+=10;reasons.push('Volume explosivo com alta');}
    else if(volR>2&&last.close<last.open){score-=10;reasons.push('Volume explosivo com baixa');}
    var signal,confidence;
    if(score>=25){signal='strong_buy';confidence=Math.min(95,60+score*0.7);}
    else if(score>=12){signal='buy';confidence=Math.min(85,50+score*0.8);}
    else if(score<=-25){signal='strong_sell';confidence=Math.min(95,60+Math.abs(score)*0.7);}
    else if(score<=-12){signal='sell';confidence=Math.min(85,50+Math.abs(score)*0.8);}
    else{signal='neutral';confidence=Math.max(25,45-Math.abs(score));}
    var labels={strong_buy:'COMPRA FORTE',buy:'COMPRA',neutral:'NEUTRO',sell:'VENDA',strong_sell:'VENDA FORTE'};
    var atrVal=ind.atr[n-1]?ind.atr[n-1].value:(last.high-last.low);
    var isBuy=signal.indexOf('buy')>=0;
    var stopLoss=parseFloat((last.close+(isBuy?-1:1)*atrVal*2).toFixed(2));
    var takeProfit=parseFloat((last.close+(isBuy?1:-1)*atrVal*3).toFixed(2));
    var rr=Math.abs(last.close-stopLoss)>0?parseFloat((Math.abs(takeProfit-last.close)/Math.abs(last.close-stopLoss)).toFixed(2)):0;
    var pivots=Pivots(last.high,last.low,last.close);
    return{signal:signal,signalLabel:labels[signal],confidence:Math.round(confidence),score:score,
        price:last.close,stopLoss:stopLoss,takeProfit:takeProfit,riskReward:rr,reasons:reasons,pivots:pivots,indicators:ind,
        timestamp:new Date().toISOString(),
        details:{rsi:rsi,macd:mc[n-1].value,macdSignal:ms[n-1].value,sma20:sma20,sma50:sma50,ema9:ema9,ema21:ema21,
            bbUpper:bbu,bbLower:bbl,stochK:sk,atr:atrVal,volumeRatio:volR}};
}
module.exports = { TA:{SMA:SMA,EMA:EMA,RSI:RSI,MACD:MACD,BB:BB,ATR:ATR,Stoch:Stoch,Pivots:Pivots}, analyze:analyze };
