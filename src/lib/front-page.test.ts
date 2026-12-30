import assert from 'node:assert/strict';
import { test } from 'node:test';
import { orderHomeAuthors, featuredStories } from './front-page.ts';

test('homepage author order follows the editorial roster and keeps unknown authors visible', () => {
  const input = ['foxy', 'other', 'ari', 'wiz-cat', 'quill', 'desk-bot', 'aviram', 'mai']
    .map((id) => ({ id }));
  assert.deepEqual(orderHomeAuthors(input).map((author) => author.id),
    ['wiz-cat', 'mai', 'aviram', 'ari', 'desk-bot', 'quill', 'foxy', 'other']);
  assert.equal(input[0].id, 'foxy');
  assert.deepEqual(orderHomeAuthors([]), []);
});

test('each featured writer keeps their latest story in editorial order and empty authors disappear', () => {
  const authors = ['earlier', 'empty', 'desk', 'later'].map(id => ({
    id, data: { kind: id === 'desk' ? 'bot' : 'human' },
  }));
  const posts = ['unlisted', 'later', 'desk', 'earlier', 'later'].map(id => ({ data: { author: { id } } }));
  const cards = featuredStories(authors, posts);
  assert.deepEqual(cards.map(card => card.author.id), ['earlier', 'desk', 'later']);
  assert.equal(cards[2].latest, posts[1]);
  assert.deepEqual(featuredStories(authors, []), []);
});
