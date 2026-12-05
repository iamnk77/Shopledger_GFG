'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var inventory = require('../lib/inventory');
var orders = require('../lib/orders');

test('FIXED BEHAVIOUR: inventory.check permits buying the last sellable unit', function () {
  var products = [{ id: 1, name: 'Tea', stock: 1, reserved: 0 }];
  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 1 }]), { ok: true });
});

test('CURRENT BEHAVIOUR: inventory.check rejects qty 2 with one sellable unit', function () {
  var products = [{ id: 1, name: 'Tea', stock: 1, reserved: 0 }];
  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 2 }]), {
    ok: false,
    msg: 'Tea is out of stock (1 sellable available)'
  });
});

test('CURRENT BEHAVIOUR: inventory.check permits qty 0', function () {
  var products = [{ id: 1, name: 'Tea', stock: 1, reserved: 0 }];
  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 0 }]), { ok: true });
});

test('FIXED BEHAVIOUR: inventory.check permits the one unreserved unit when stock is 4 and 3 are reserved', function () {
  var products = [{ id: 1, name: 'Tea', stock: 4, reserved: 3 }];
  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 1 }]), { ok: true });
});

test('FIXED BEHAVIOUR: cancelling a pending order restores its stock exactly once', function () {
  var product = { id: 1, sku: 'TEA-1', name: 'Tea', hsn: '0902', price: 10, stock: 4, reserved: 3 };
  var db = {
    products: [product],
    orders: [],
    nextOrderId: 1001,
    customers: [],
    settlements: []
  };
  var items = [{ id: product.id, sku: product.sku, name: product.name, hsn: product.hsn, price: product.price, qty: 1 }];
  var before = { stock: product.stock, reserved: product.reserved };

  inventory.reserve(db.products, items);
  var afterReserve = { stock: product.stock, reserved: product.reserved };
  var order = orders.add(db, { status: 'pending', items: items, total: 10, paymentMode: 'cash' });
  var result = orders.cancel(db, order.id, 'test cancellation');
  var afterCancel = { stock: product.stock, reserved: product.reserved };

  assert.equal(result.ok, true);
  assert.deepEqual({ before: before, afterReserve: afterReserve, afterCancel: afterCancel }, {
    before: { stock: 4, reserved: 3 },
    afterReserve: { stock: 3, reserved: 3 },
    afterCancel: { stock: 4, reserved: 3 }
  });
  assert.equal(orders.cancel(db, order.id, 'duplicate cancellation').ok, false);
});

test('FIXED BEHAVIOUR: exactly remaining sellable stock can be sold and cancellation restores it once', function () {
  var product = { id: 1, sku: 'TEA-1', name: 'Tea', hsn: '0902', price: 10, stock: 4, reserved: 3 };
  var db = {
    products: [product],
    orders: [],
    nextOrderId: 1001,
    customers: [],
    settlements: []
  };
  var items = [{ id: product.id, sku: product.sku, name: product.name, hsn: product.hsn, price: product.price, qty: 1 }];

  assert.deepEqual(inventory.check(db.products, items), { ok: true });
  assert.equal(inventory.check(db.products, [{ id: product.id, qty: 2 }]).ok, false);
  var order = orders.add(db, { status: 'pending', items: items, total: 10, paymentMode: 'cash' });
  inventory.reserve(db.products, items);
  var afterReserve = { stock: product.stock, reserved: product.reserved };

  assert.equal(orders.cancel(db, order.id, 'test cancellation').ok, true);
  var afterCancel = { stock: product.stock, reserved: product.reserved };
  assert.equal(orders.cancel(db, order.id, 'duplicate cancellation').ok, false);
  assert.deepEqual({ afterReserve: afterReserve, afterCancel: afterCancel }, {
    afterReserve: { stock: 3, reserved: 3 },
    afterCancel: { stock: 4, reserved: 3 }
  });
});
