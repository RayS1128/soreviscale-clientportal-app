import {test} from 'node:test'
import assert from 'node:assert/strict'
import {periods, report, campaigns, csv, isoDate} from '../src/data.ts'

for (const period of periods) {
  test(period + ' days of ads reconcile with campaign and funnel totals', () => {
    const data = report(period)
    assert.equal(data.current.length,period)
    assert.equal(data.prior.length,period)
    assert.equal(+data.current[0].date - data.prior.at(-1).date,86400000)
    const rows = campaigns.map((_,i) => report(period,i))
    for(const key of ['stats','prev']) {
      const {counts,spend,leads,cpl,booked,contacts} = data[key]
      assert.equal(leads,counts[0])
      assert.equal(booked,counts[3])
      assert.equal(cpl,spend/leads)
      assert.equal(new Set(contacts.map(c=>c.id)).size,leads)
      assert.equal(Math.round(rows.reduce((s,row)=>s+row[key].spend,0)*100),spend*100)
      counts.forEach((n,i) => {
        if(i>0) assert.ok(n<=counts[i-1])
        assert.equal(rows.reduce((s,row)=>s+row[key].counts[i],0),n)
      })
    }
  })
  test(period+' days exported at daily campaign granularity', () => {
    const data = report(period)
    const rows = csv(data).split('\r\n').slice(2).map(row=>row.split(','))
    assert.equal(rows.length,campaigns.length*period)
    assert.equal(rows[0][0],isoDate(data.current[0].date))
    assert.equal(rows.at(-1)[0],isoDate(data.current.at(-1).date))
    assert.equal(rows.reduce((s,r)=>s+Number(r[3]),0),data.stats.leads)
    assert.equal(rows.reduce((s,r)=>s+Number(r[7]),0),data.stats.booked)
    assert.ok(!csv(data).includes('NaN'))
  })
}

test('campaign-filtered export only includes the selected campaign and the same leads as the dashboard', () => {
  for (const period of periods) {
    for (const [index,campaign] of campaigns.entries()) {
      const data = report(period,index)
      const rows = csv(data).split('\r\n').slice(2).map(row=>row.split(','))
      assert.equal(rows.length,period)
      assert.ok(rows.every(row => row[1]===campaign.name))
      assert.equal(rows.reduce((sum,row)=>sum+Number(row[3]),0),data.stats.leads)
      assert.equal(Math.round(rows.reduce((sum,row)=>sum+Number(row[2]),0)*100),Math.round(data.stats.spend*100))
    }
  }
})
