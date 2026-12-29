import assert from 'node:assert/strict';
import test from 'node:test';
import remarkFilterHtmlComments from '../frontend/src/markdown/remark-filter-html-comments.js';

test('removes HTML comments while preserving fenced-code contents', () => {
  const tree = {
    type: 'root',
    children: [
      { type: 'html', value: '<!-- issue template -->' },
      { type: 'paragraph', children: [{ type: 'text', value: 'Visible description' }] },
      { type: 'code', lang: 'html', value: '<!-- example comment -->' },
    ],
  };

  remarkFilterHtmlComments()(tree);

  assert.deepEqual(tree.children.map(({ type }) => type), ['paragraph', 'code']);
  assert.equal(tree.children[1].value, '<!-- example comment -->');
});
