var A=require('./agents.js');
[['wedding','2026-12-20',150000,80],['hackathon','2027-02-10',40000,200],['birthday','2026-12-12',20000,60],['conference','2026-12-05',500000,300],['fest','2027-03-01',90000,1200]].forEach(function(c){
 var r=A.plan({type:c[0],date:c[1],budget:c[2],guests:c[3],today:new Date('2026-12-09T12:00:00Z')});
 var sum=r.job.budget.reduce(function(a,b){return a+b.amount},0);
 console.log(c[0],'rounds',r.rounds,'approved',r.approved,'blocked',r.blocked,'sumOK',sum===c[2],'sched',r.job.schedule.length,'warn',r.warnings.length);
 r.logs.filter(function(l){return l.who==='D'}).forEach(function(l){console.log('  D:',l.msg.slice(0,140))});
});
