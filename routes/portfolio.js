var express = require('express');
var router = express.Router();
var fs = require('fs');
var path = require('path');
var DB = path.join(__dirname, '..', 'data', 'portfolio.json');
function load() { try { var dir=path.dirname(DB); if(!fs.existsSync(dir))fs.mkdirSync(dir,{recursive:true}); if(fs.existsSync(DB))return JSON.parse(fs.readFileSync(DB,'utf8')); } catch(e){} return {capital:50000,positions:[],history:[]}; }
function save(d) { var dir=path.dirname(DB); if(!fs.existsSync(dir))fs.mkdirSync(dir,{recursive:true}); fs.writeFileSync(DB,JSON.stringify(d,null,2)); }
router.get('/', function(req,res) { var db=load(); res.json({success:true,data:db}); });
router.post('/operation', function(req,res) { var db=load(); var b=req.body;
    var op={id:Date.now(),symbol:(b.symbol||'').toUpperCase(),type:b.type||'buy',quantity:parseInt(b.quantity)||100,entryPrice:parseFloat(b.entryPrice)||0,status:'open',openedAt:new Date().toISOString()};
    if(!db.positions)db.positions=[];db.positions.push(op);save(db);res.json({success:true,data:op}); });
module.exports = router;