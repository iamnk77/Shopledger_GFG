'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var orders = require('../lib/orders');
var dates = require('../lib/dates');
var ledger = require('../lib/ledger');

function sampleOrders() {
  return {
    orders: [
      { id: 1, date: '15/03/2022' },
      { id: 2, date: '30/01/2022' },
      { id: 3, date: '28/12/2021' }
    ]
  };
}

function sampleLedger() {
  return {
    customers: [{
      id: 7,
      name: 'Meera',
      openingBalance: 0,
      totalBilled: 2432.01,
      totalSettled: 1200
    }],
    settlements: [],
    nextSettlementId: 501
  };
}

test('FIXED BEHAVIOUR: orders.list sorts mixed DD/MM/YYYY dates newest first', function () {
  var result = orders.list(sampleOrders());
  assert.deepEqual(result.map(function (o) { return o.date; }), [
    '15/03/2022', '30/01/2022', '28/12/2021'
  ]);
});

test('FIXED BEHAVIOUR: orders.list filters DD/MM/YYYY data using YYYY-MM-DD bounds', function () {
  var db = sampleOrders();
  var fromOnly = orders.list(db, { from: '2022-02-01' });
  var bounded = orders.list(db, { from: '2022-01-01', to: '2022-02-28' });
  assert.deepEqual(fromOnly.map(function (o) { return o.date; }), ['15/03/2022']);
  assert.deepEqual(bounded.map(function (o) { return o.date; }), ['30/01/2022']);
});

test('FIXED BEHAVIOUR: dates.normalizeDateKey returns sortable YYYY-MM-DD keys', function () {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '2022-03-15');
  assert.equal(dates.normalizeDateKey(' 15/03/2022 '), '2022-03-15');
  assert.equal(dates.normalizeDateKey(''), '');
  assert.equal(dates.normalizeDateKey('2022-3'), '2022-3');
});

test('CURRENT BEHAVIOUR: numeric settlement reduces Meera balance to 732.01', function () {
  var db = sampleLedger();
  var result = ledger.recordSettlement(db, 7, 500, 'cash');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('FIXED BEHAVIOUR: string settlement amount is converted before updating totals', function () {
  var db = sampleLedger();
  var result = ledger.recordSettlement(db, 7, '500', 'upi');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('FIXED BEHAVIOUR: zero, negative, and non-numeric settlement amounts are rejected', function () {
  [0, -1, 'abc'].forEach(function (amount) {
    var db = sampleLedger();
    var result = ledger.recordSettlement(db, 7, amount, 'cash');
    assert.equal(result.ok, false);
    assert.equal(result.error, 'Settlement amount must be greater than zero');
    assert.equal(db.customers[0].totalSettled, 1200);
    assert.equal(db.settlements.length, 0);
  });
});

