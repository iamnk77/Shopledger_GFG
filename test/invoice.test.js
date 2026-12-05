'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

function order(id, items, coupon) {
  return { id: id, items: items, coupon: coupon || '' };
}

function compare(id, items, coupon) {
  var currentOrder = order(id, items, coupon);
  return {
    invoice: invoice.computeInvoiceFigures(currentOrder),
    checkout: pricing.computeTotals(items, coupon)
  };
}

test('CURRENT BEHAVIOUR: #1001 mixed 5% and 12% invoice uses item rates when supplied', function () {
  var result = compare(1001, [
    { name: 'Rice', price: 100, qty: 2, hsn: '1006', gstRate: 5 },
    { name: 'Ghee', price: 200, qty: 1, hsn: '0405', gstRate: 12 }
  ], '');

  assert.deepEqual(result.invoice, {
    subtotal: 400, discount: 0, tax: 34, cgst: 17, sgst: 17, total: 434,
    rows: [
      { name: 'Rice', sku: '-', hsn: '1006', qty: 2, price: 100, gstPercent: 5, line: 200, lineTax: 10 },
      { name: 'Ghee', sku: '-', hsn: '0405', qty: 1, price: 200, gstPercent: 12, line: 200, lineTax: 24 }
    ]
  });
  assert.equal(result.checkout.subtotal, 400);
  assert.equal(result.checkout.tax, 34);
  assert.equal(result.checkout.total, 434);
});

test('FIXED BEHAVIOUR: #1002 SAVE10 uses checkout discount before GST', function () {
  var result = compare(1002, [
    { name: 'Rice', price: 500, qty: 1, hsn: '1006', gstRate: 5 },
    { name: 'Ghee', price: 500, qty: 1, hsn: '0405', gstRate: 12 }
  ], 'SAVE10');

  assert.equal(result.invoice.subtotal, 1000);
  assert.equal(result.invoice.tax, 76.5);
  assert.equal(result.invoice.discount, 100);
  assert.equal(result.invoice.total, 976.5);
  assert.equal(result.checkout.discount, 100);
  assert.equal(result.checkout.tax, 76.5);
  assert.equal(result.checkout.total, 976.5);
});

test('FIXED BEHAVIOUR: #1004 SAVE10 respects the configured ₹150 cap before GST', function () {
  var result = compare(1004, [
    { name: 'Rice', price: 1120, qty: 1, hsn: '1006', gstRate: 5 },
    { name: 'Ghee', price: 1120, qty: 1, hsn: '0405', gstRate: 12 }
  ], 'SAVE10');

  assert.equal(result.invoice.subtotal, 2240);
  assert.equal(result.invoice.tax, 177.65);
  assert.equal(result.invoice.discount, 150);
  assert.equal(result.invoice.total, 2267.65);
  assert.equal(result.checkout.discount, 150);
  assert.equal(result.checkout.total, 2267.65);
});

test('CURRENT BEHAVIOUR: #1008 all 18% invoice matches checkout before discounts', function () {
  var result = compare(1008, [
    { name: 'Tea', price: 300, qty: 2, hsn: '0902', gstRate: 18 },
    { name: 'Coffee', price: 200, qty: 1, hsn: '0901', gstRate: 18 }
  ], '');

  assert.equal(result.invoice.subtotal, 800);
  assert.equal(result.invoice.tax, 144);
  assert.equal(result.invoice.total, 944);
  assert.equal(result.checkout.subtotal, 800);
  assert.equal(result.checkout.tax, 144);
  assert.equal(result.checkout.total, 944);
});

test('FIXED BEHAVIOUR: invoice matches checkout HSN GST and capped SAVE10 totals', function () {
  var mixed = compare(1001, [
    { name: 'Rice', price: 100, qty: 2, hsn: '1006', gstRate: 5 },
    { name: 'Ghee', price: 200, qty: 1, hsn: '0405', gstRate: 12 }
  ], '');
  var capped = compare(1004, [
    { name: 'Rice', price: 1120, qty: 1, hsn: '1006', gstRate: 5 },
    { name: 'Ghee', price: 1120, qty: 1, hsn: '0405', gstRate: 12 }
  ], 'SAVE10');

  assert.deepEqual(mixed.invoice, {
    subtotal: mixed.checkout.subtotal,
    discount: mixed.checkout.discount,
    tax: mixed.checkout.tax,
    cgst: mixed.checkout.cgst,
    sgst: mixed.checkout.sgst,
    total: mixed.checkout.total,
    rows: mixed.invoice.rows
  });
  assert.deepEqual(capped.invoice, {
    subtotal: capped.checkout.subtotal,
    discount: capped.checkout.discount,
    tax: capped.checkout.tax,
    cgst: capped.checkout.cgst,
    sgst: capped.checkout.sgst,
    total: capped.checkout.total,
    rows: capped.invoice.rows
  });
  assert.deepEqual(mixed.invoice.rows.map(function (row) { return row.lineTax; }), [10, 24]);
  assert.deepEqual(capped.invoice.rows.map(function (row) { return row.lineTax; }), [52.25, 125.4]);
});
