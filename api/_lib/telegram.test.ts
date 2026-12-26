import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getReminderCheckDelay,
  parseFlightIata,
  shouldSendDepartureReminder,
} from './telegram';

test('normalizes valid flight codes and rejects malformed codes', () => {
  assert.equal(parseFlightIata(' af 1427 '), 'AF1427');
  assert.equal(parseFlightIata('123456789'), null);
  assert.equal(parseFlightIata('AF-1427'), null);
});

test('increases reminder polling frequency as departure approaches', () => {
  assert.equal(getReminderCheckDelay(361), 60);
  assert.equal(getReminderCheckDelay(61), 15);
  assert.equal(getReminderCheckDelay(60), 5);
});

test('sends a departure reminder in the ten-minute window, including missed checks', () => {
  assert.equal(shouldSendDepartureReminder(10), true);
  assert.equal(shouldSendDepartureReminder(11), false);
  assert.equal(shouldSendDepartureReminder(-1), true);
});
