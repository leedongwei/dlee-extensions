import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const { MASK, parseUsernames, usernamePattern, maskText } = createRequire(import.meta.url)('../mask.js');

test('parses usernames however they are written', () => {
  const { names, invalid } = parseUsernames('dan_1, u/Some-One\n/user/third/\nhttps://www.reddit.com/user/fourth/comments/?x=1 DAN_1');
  assert.deepEqual(names, ['dan_1', 'Some-One', 'third', 'fourth']);
  assert.deepEqual(invalid, []);
  assert.deepEqual(parseUsernames('ab no.dots ok_name').invalid, ['ab', 'no.dots']);
  assert.deepEqual(parseUsernames(' \n').names, []);
});

test('masks whole usernames only, in any case', () => {
  const pattern = usernamePattern(['dan', 'other-one']);
  const mask = (text) => maskText(text, pattern);
  assert.equal(mask('u/dan, Dan (12) and /user/DAN/'), `u/${MASK}, ${MASK} (12) and /user/${MASK}/`);
  assert.equal(mask("other-one's post"), `${MASK}'s post`);
  for (const text of ['danny', 'dan-smith', 'dan_1', 'x-dan', 'another-one']) assert.equal(mask(text), text);
  assert.equal(usernamePattern([]), null);
});
